# Vendored libraries

All of them are served from this site as plain files so the pages keep their `script-src 'self'`
policy and never call a CDN. None is modified.

## pdf-lib 1.17.1 - MIT

`pdf-lib.min.js`, 525 KB. Creates and edits PDF files: merge, split, rotate, images to PDF.
Source: https://github.com/Hopding/pdf-lib

MIT License

Copyright (c) 2019 Andrew Dillon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## pdf.js 3.11.174 - Apache-2.0

`pdf.min.js` (320 KB) and `pdf.worker.min.js` (1.06 MB). Renders PDF pages onto a canvas so
"PDF to images" can produce real images. Source: https://github.com/mozilla/pdf.js
The full licence is in `LICENSE-pdfjs.txt`; the minified files keep their licence header.

## MediaBunny 1.66.5 - MPL-2.0

`mediabunny.min.mjs`, 760 KB (197 KB gzipped). Reads and writes media containers on top of the
browser's own WebCodecs encoders and decoders: trimming, compressing, resizing and stripping
audio from video. Loaded by dynamic import, only on the video tool pages.
Source: https://github.com/Vanilagy/mediabunny
License: Mozilla Public License 2.0, full text in `LICENSE-mediabunny.txt`. The file is shipped
unmodified; if you edit it, that file's changes stay under the MPL.

## lamejs 1.2.1 - LGPL-3.0

`lame.min.js`, 156 KB (55 KB gzipped). The MP3 encoder used by the audio tools. Loaded only when
someone asks for an MP3.
Source: https://github.com/zhuker/lamejs
License: GNU Lesser General Public License, version 3. The full licence text is in
`LICENSE-lamejs.txt`. The file is shipped unmodified and its source is at the URL above. The site
footer credits LAME and MediaBunny with links to both sources and to this file.

## acorn 8.15.0 - MIT

`acorn.min.js`, 116 KB. Reads JavaScript so the code checker can point at a real syntax error
instead of guessing. Source: https://github.com/acornjs/acorn

MIT License

Copyright (C) 2012-2022 by various contributors (see AUTHORS)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
