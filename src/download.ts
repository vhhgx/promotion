// Save a file to the user's Downloads folder. The desktop shell serves
// /output and /assets from its custom mygo:// scheme, where WebKit cannot
// download directly from an <a download> link; fetching the file into a blob
// first works both in the app and in a regular browser.
export async function download(url: string, filename: string) {
  let href = url
  let revoke = false
  if (!url.startsWith('blob:') && !url.startsWith('data:')) {
    const res = await fetch(url)
    if (!res.ok) throw Error('无法读取文件')
    href = URL.createObjectURL(await res.blob())
    revoke = true
  }
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  if (revoke) setTimeout(() => URL.revokeObjectURL(href), 30000)
}
