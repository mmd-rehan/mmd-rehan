/* The cookie notice, on every page. Microsoft Clarity is the only thing on this site that sets
   cookies, and it is not requested until the visitor presses OK. This is a plain blocking script at
   the top of <body>, so the notice and the room it needs are there from the first paint. */
(function () {
  var KEY = 'mmd-rehan.cookies'
  var CLARITY = 'yx2umwiuvl'
  var root = document.documentElement

  // storage throws when the browser blocks it; then the notice just shows again next time
  function accepted() {
    try { return localStorage.getItem(KEY) === 'ok' } catch (e) { return false }
  }
  function remember() {
    try { localStorage.setItem(KEY, 'ok') } catch (e) { /* see above */ }
  }

  function startClarity() {
    // the live site only, so local work and previews stay out of the numbers
    if (!/^(www\.)?mmd-rehan\.com$/.test(location.hostname) || window.clarity) return
    window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments) }
    // Clarity's tag still fetches an image that sets Microsoft's ad cookies; the img-src rule in vercel.json stops it
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
    var tag = document.createElement('script')
    tag.async = true
    tag.src = 'https://www.clarity.ms/tag/' + CLARITY
    document.head.appendChild(tag)
  }

  if (accepted()) return startClarity()

  var notice = document.createElement('section')
  notice.className = 'cookies'
  notice.setAttribute('aria-label', 'Cookies')
  notice.innerHTML =
    '<p>I use cookies from Microsoft Clarity to see how this site is used and improve it. <a href="/cookies">About cookies</a></p>' +
    '<button class="btn solid" type="button">OK</button>'
  document.body.prepend(notice)

  // home.css uses --notice to keep buttons, focused items and the end of the page clear of the card
  function makeRoom() {
    var bottom = parseFloat(getComputedStyle(notice).bottom) || 0
    root.style.setProperty('--notice', Math.ceil(notice.offsetHeight + bottom) + 'px')
  }
  makeRoom()
  var watch = window.ResizeObserver && new ResizeObserver(makeRoom)
  if (watch) watch.observe(notice)

  notice.querySelector('button').addEventListener('click', function () {
    remember()
    if (watch) watch.disconnect()
    notice.remove()
    root.style.removeProperty('--notice')
    startClarity()
  })
})()
