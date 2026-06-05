// TimeMark Content Script
// Runs on YouTube pages — fetches transcript and controls video playback

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getTranscript') {
    fetchTranscript(message.videoId)
      .then(transcript => sendResponse({ transcript }))
      .catch(err => sendResponse({ error: err.message }));
    return true; // keep channel open for async
  }

  if (message.action === 'seekTo') {
    seekVideo(message.seconds);
    sendResponse({ ok: true });
  }
});

// ── Seek video to timestamp ──
function seekVideo(seconds) {
  const video = document.querySelector('video');
  if (video) {
    video.currentTime = seconds;
    video.play();
  }
}

// ── Fetch YouTube transcript ──
async function fetchTranscript(videoId) {
  // Strategy 1: Try YouTube's timedtext API via page's ytInitialPlayerResponse
  try {
    const segments = await getTranscriptFromPlayerResponse();
    if (segments && segments.length > 0) return segments;
  } catch (error) {
    void error;
  }

  // Strategy 2: Direct timedtext fetch
  try {
    const segments = await fetchTimedTextDirect(videoId);
    if (segments && segments.length > 0) return segments;
  } catch (error) {
    void error;
  }

  // Strategy 3: Record the video audio and send it to a transcription service
  try {
    const segments = await transcribeFromVideoAudio();
    if (segments && segments.length > 0) return segments;
  } catch (error) {
    void error;
  }

  throw new Error('No transcript could be generated for this video.');
}

// ── Strategy 1: Extract from ytInitialPlayerResponse in page ──
async function getTranscriptFromPlayerResponse() {
  // Get caption tracks from YouTube's embedded data
  const scripts = Array.from(document.querySelectorAll('script'));
  let playerResponse = null;

  for (const script of scripts) {
    const text = script.textContent;
    if (text.includes('ytInitialPlayerResponse')) {
      const match = text.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});/s);
      if (match) {
        try {
          playerResponse = JSON.parse(match[1]);
        } catch (error) {
          void error;
        }
        break;
      }
    }
  }

  if (!playerResponse) return null;

  const tracks = playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
  if (!tracks || tracks.length === 0) return null;

  // Prefer English, fallback to first
  const track = tracks.find(t => t.languageCode?.startsWith('en')) || tracks[0];
  const url = track.baseUrl + '&fmt=json3';

  const resp = await fetch(url);
  if (!resp.ok) return null;

  const data = await resp.json();
  return parseTranscriptJSON3(data);
}

// ── Strategy 2: Fetch directly from timedtext API ──
async function fetchTimedTextDirect(videoId) {
  const url = `https://www.youtube.com/api/timedtext?v=${videoId}&lang=en&fmt=json3`;
  const resp = await fetch(url);
  if (!resp.ok) return null;
  const data = await resp.json();
  return parseTranscriptJSON3(data);
}

// ── Strategy 3: Capture audio and transcribe it through a backend ──
async function transcribeFromVideoAudio() {
  const video = document.querySelector('video');
  if (!video) {
    throw new Error('Video element not found.');
  }

  const captureStream = video.captureStream?.() || video.mozCaptureStream?.();
  if (!captureStream) {
    throw new Error('This browser does not support video audio capture.');
  }

  const audioTracks = captureStream.getAudioTracks();
  if (!audioTracks.length) {
    throw new Error('No audio track found on the video.');
  }

  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : 'audio/webm';

  const audioBlob = await recordAudioUntilVideoEnds(new MediaStream(audioTracks), video, mimeType);
  return sendAudioForTranscription(audioBlob);
}

function recordAudioUntilVideoEnds(stream, video, mimeType) {
  return new Promise((resolve, reject) => {
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => reject(new Error('Failed to record video audio.'));
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));

    const stopRecorder = () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    video.addEventListener('ended', stopRecorder, { once: true });
    recorder.start();
  });
}

async function sendAudioForTranscription(audioBlob) {
  const formData = new FormData();
  formData.append('file', audioBlob, 'youtube-audio.webm');

  const response = await fetch('http://localhost:3001/api/transcribe', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Transcription service failed.');
  }

  const data = await response.json();

  if (Array.isArray(data.segments) && data.segments.length > 0) {
    return data.segments;
  }

  if (data.text) {
    return [{ start: 0, end: 0, text: data.text }];
  }

  throw new Error('No transcript returned by transcription service.');
}

// ── Parse YouTube JSON3 transcript format ──
function parseTranscriptJSON3(data) {
  if (!data?.events) return [];
  return data.events
    .filter(e => e.segs && e.tStartMs !== undefined)
    .map(e => ({
      start: e.tStartMs / 1000,
      end: (e.tStartMs + (e.dDurationMs || 3000)) / 1000,
      text: e.segs.map(s => s.utf8 || '').join('').replace(/\n/g, ' ').trim()
    }))
    .filter(seg => seg.text.length > 0);
}
