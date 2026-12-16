/* Shared audio and video helpers. Everything runs in the page: no upload, no network.
   Audio decoding uses the browser's own decoder; MP3 encoding uses the vendored encoder;
   video work uses the vendored MediaBunny library over the browser's WebCodecs encoders. */
(function(){
  'use strict';
  var L = window.LSC;
  var ac = null;

  function ctx(){
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    return ac;
  }

  /* Decode any audio file the browser understands, or the audio track of a video file. */
  function decode(file){
    return file.arrayBuffer().then(function(ab){
      return new Promise(function(resolve, reject){
        var done = false;
        var ok = function(b){ if (!done) { done = true; resolve(b); } };
        var bad = function(e){ if (!done) { done = true; reject(e || new Error('decode_failed')); } };
        var p;
        try { p = ctx().decodeAudioData(ab, ok, bad); } catch (e) { return bad(e); }
        if (p && typeof p.then === 'function') p.then(ok, bad);
      });
    });
  }

  function clamp(v, lo, hi){ return Math.min(hi, Math.max(lo, v)); }

  /* Keep the samples between two times, without resampling anything. */
  function slice(buffer, start, end){
    var sr = buffer.sampleRate;
    var s0 = Math.round(clamp(start, 0, buffer.duration) * sr);
    var s1 = Math.round(clamp(end, 0, buffer.duration) * sr);
    if (s1 <= s0) s1 = Math.min(buffer.length, s0 + 1);
    var n = s1 - s0;
    var out = new AudioBuffer({ length: n, numberOfChannels: buffer.numberOfChannels, sampleRate: sr });
    for (var c = 0; c < buffer.numberOfChannels; c++){
      out.copyToChannel(buffer.getChannelData(c).subarray(s0, s1), c);
    }
    return out;
  }

  /* Play the buffer faster or slower. This is the tape effect: pitch moves with speed. */
  function changeSpeed(buffer, rate){
    var frames = Math.max(1, Math.round(buffer.length / rate));
    var oac = new OfflineAudioContext(buffer.numberOfChannels, frames, buffer.sampleRate);
    var src = oac.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    src.connect(oac.destination);
    src.start(0);
    return oac.startRendering();
  }

  /* 16-bit PCM WAV. */
  function toWav(buffer){
    var ch = buffer.numberOfChannels, sr = buffer.sampleRate, n = buffer.length;
    var data = new DataView(new ArrayBuffer(44 + n * ch * 2));
    var w = function(off, s){ for (var i = 0; i < s.length; i++) data.setUint8(off + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); data.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE');
    w(12, 'fmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true);
    data.setUint16(22, ch, true); data.setUint32(24, sr, true);
    data.setUint32(28, sr * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
    w(36, 'data'); data.setUint32(40, n * ch * 2, true);
    var chans = [];
    for (var c = 0; c < ch; c++) chans.push(buffer.getChannelData(c));
    var off = 44;
    for (var i = 0; i < n; i++){
      for (var c2 = 0; c2 < ch; c2++){
        var s = chans[c2][i];
        data.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        off += 2;
      }
    }
    return new Blob([data.buffer], { type: 'audio/wav' });
  }

  /* MP3 through the vendored encoder, loaded only when someone asks for MP3. */
  function toMp3(buffer, kbps){
    return L.load('/vendor/lame.min.js').then(function(){
      var enc = new window.lamejs.Mp3Encoder(buffer.numberOfChannels > 1 ? 2 : 1, buffer.sampleRate, kbps || 128);
      var left = buffer.getChannelData(0);
      var right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
      var block = 1152, parts = [];
      for (var i = 0; i < buffer.length; i += block){
        var m = Math.min(block, buffer.length - i);
        var li = new Int16Array(m), ri = new Int16Array(m);
        for (var j = 0; j < m; j++){
          var s = left[i + j];
          li[j] = s < 0 ? s * 0x8000 : s * 0x7FFF;
          if (right){ var s2 = right[i + j]; ri[j] = s2 < 0 ? s2 * 0x8000 : s2 * 0x7FFF; }
        }
        var out = right ? enc.encodeBuffer(li, ri) : enc.encodeBuffer(li);
        if (out.length) parts.push(new Int8Array(out));
      }
      var tail = enc.flush();
      if (tail.length) parts.push(new Int8Array(tail));
      return new Blob(parts, { type: 'audio/mpeg' });
    });
  }

  function encodeAudio(buffer, format, kbps){
    return format === 'wav' ? Promise.resolve(toWav(buffer)) : toMp3(buffer, kbps);
  }

  /* MediaBunny is an ES module, so it is imported only when a video tool is used. */
  var mbp = null;
  function mb(){
    if (!mbp) mbp = import('/vendor/mediabunny.min.mjs');
    return mbp;
  }

  function probe(file){
    return mb().then(function(M){
      var input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
      return input.computeDuration().then(function(d){
        return input.getPrimaryVideoTrack().then(function(v){
          return input.getPrimaryAudioTrack().then(function(a){
            var info = {
              duration: d,
              width: v ? v.displayWidth : 0,
              height: v ? v.displayHeight : 0,
              hasVideo: !!v,
              hasAudio: !!a
            };
            try { input.dispose(); } catch (e) {}
            return info;
          });
        });
      });
    });
  }

  /* One transcode path for trim, compress, resize and mute.
     opts: {width, height, bitrate, quality, frameRate, discardAudio, trim:{start,end}, copy, onProgress} */
  function video(file, opts){
    opts = opts || {};
    return mb().then(function(M){
      var input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
      return input.getPrimaryVideoTrack().then(function(vt){
        if (!vt) throw new Error('no_video');
        var srcW = vt.displayWidth, srcH = vt.displayHeight;
        var w = opts.width || srcW;
        var h = opts.height || Math.round(w * srcH / srcW);
        var inCodec = vt.codec || '';
        var inputIsMp4 = ['avc', 'hevc', 'av1', 'mpeg4'].indexOf(inCodec) >= 0;
        var wantMp4 = opts.container === 'mp4' || (opts.container !== 'webm' && inputIsMp4);
        return M.canEncodeVideo(wantMp4 ? 'avc' : 'vp9', { width: w, height: h }).then(function(canV){
          return M.canEncodeAudio(wantMp4 ? 'aac' : 'opus').then(function(canA){
            /* MP4 with Opus is a bad trade, so when the browser cannot encode AAC we write WebM instead. */
            if (wantMp4 && !(canV && canA) && !opts.copy){
              wantMp4 = false;
              return M.canEncodeVideo('vp9', { width: w, height: h });
            }
            return canV;
          });
        }).then(function(canVideo){
          var format = wantMp4 ? new M.Mp4OutputFormat() : new M.WebMOutputFormat();
          var videoCodecs = wantMp4 ? ['avc', 'vp9', 'vp8'] : ['vp9', 'vp8', 'avc'];
          return M.getFirstEncodableVideoCodec(videoCodecs, { width: w, height: h }).then(function(codec){
            if (!codec) throw new Error('no_encoder');
            return M.getFirstEncodableAudioCodec(wantMp4 ? ['aac'] : ['opus', 'aac']).then(function(acodec){
              var output = new M.Output({ format: format, target: new M.BufferTarget() });
              var videoOpts = { codec: opts.copy ? (inCodec || codec) : codec, width: w, height: h, fit: 'contain' };
              if (opts.bitrate) videoOpts.bitrate = opts.bitrate;
              if (opts.frameRate) videoOpts.frameRate = opts.frameRate;
              if (opts.copy) videoOpts.forceTranscode = false;
              var audioOpts;
              if (opts.discardAudio) audioOpts = { discard: true };
              else if (opts.copy) audioOpts = { forceTranscode: false };
              else audioOpts = { codec: acodec || 'opus', bitrate: 96000 };
              var convOpts = { input: input, output: output, video: videoOpts, audio: audioOpts, showWarnings: false };
              if (opts.trim && ((opts.trim.start || 0) > 0 || (opts.trim.end || 0) > 0)) convOpts.trim = opts.trim;
              if (opts.copy) convOpts.copy = { mode: 'preferred' };
              return M.Conversion.init(convOpts).then(function(conv){
                if (!conv.isValid) throw new Error('invalid');
                if (typeof opts.onProgress === 'function') conv.onProgress = opts.onProgress;
                return conv.execute().then(function(){
                  var buf = output.target.buffer;
                  if (!buf) throw new Error('empty');
                  return {
                    blob: new Blob([buf], { type: format.mimeType }),
                    ext: format.fileExtension,
                    codec: codec,
                    audio: opts.discardAudio ? null : (opts.copy ? 'copied' : acodec),
                    width: w,
                    height: h
                  };
                });
              });
            });
          });
        });
      });
    });
  }

  /* What the encoder will actually produce, worked out before anything runs, so
     the page can say the output format up front instead of after the fact. The
     choice mirrors video(): MP4 when the browser can encode H.264 and AAC,
     otherwise WebM, because MP4 with Opus is a bad trade. */
  function videoPlan(file, opts){
    opts = opts || {};
    return mb().then(function(M){
      var input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
      return input.getPrimaryVideoTrack().then(function(vt){
        if (!vt) throw new Error('no_video');
        var inCodec = vt.codec || '';
        var inputIsMp4 = ['avc', 'hevc', 'av1', 'mpeg4'].indexOf(inCodec) >= 0;
        var wantMp4 = inputIsMp4;
        var size = { width: opts.width || vt.displayWidth, height: opts.height || vt.displayHeight };
        return M.canEncodeVideo(wantMp4 ? 'avc' : 'vp9', size).then(function(canV){
          return M.canEncodeAudio(wantMp4 ? 'aac' : 'opus').then(function(canA){
            if (wantMp4 && !(canV && canA)) wantMp4 = false;
            return M.getFirstEncodableVideoCodec(wantMp4 ? ['avc', 'vp9', 'vp8'] : ['vp9', 'vp8', 'avc'], size).then(function(vc){
              if (!vc) throw new Error('no_encoder');
              return M.getFirstEncodableAudioCodec(wantMp4 ? ['aac'] : ['opus', 'aac']).then(function(ac){
                return { ext: wantMp4 ? 'mp4' : 'webm', videoCodec: vc, audioCodec: ac || 'opus', inCodec: inCodec, inputIsMp4: inputIsMp4 };
              });
            });
          });
        });
      });
    });
  }

  /* Wire one file input plus its drop zone: show the name, keep the file, enable the button. */
  function pick(opts){
    var input = opts.input, drop = opts.drop, nameEl = opts.name, goEl = opts.go;
    var file = null, onFile = opts.onFile || function(){};
    var note = L.fileNote(nameEl);
    function set(f){
      file = f || null;
      if (nameEl) note(file ? file.name + ' · ' + L.bytes(file.size) : '');
      if (goEl) goEl.disabled = !file;
      onFile(file);
    }
    function take(fl){ if (fl && fl.length) set(fl[0]); }
    if (input){
      /* The input keeps its File: resetting it can leave the picked file unreadable. */
      input.addEventListener('change', function(){ take(input.files); });
    }
    if (drop){
      ['dragenter', 'dragover'].forEach(function(ev){
        drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); });
      });
      ['dragleave', 'drop'].forEach(function(ev){
        drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); });
      });
      drop.addEventListener('drop', function(e){
        if (e.dataTransfer && e.dataTransfer.files) take(e.dataTransfer.files);
      });
    }
    set(null);
    return { get: function(){ return file; }, set: set };
  }

  window.LSCMedia = {
    decode: decode, slice: slice, changeSpeed: changeSpeed,
    toWav: toWav, toMp3: toMp3, encodeAudio: encodeAudio,
    probe: probe, video: video, videoPlan: videoPlan, mb: mb, pick: pick
  };
})();
