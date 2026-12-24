// Orbit Studio desktop shell: a MyGo app that embeds the Vite frontend and
// serves the former server.mjs API (assets, gallery, fonts, upload, render)
// over the app's own mygo:// protocol. No Node, no Chrome, no listening port.
package main

import (
	"embed"
	"log"
	"os"
	"path/filepath"

	"github.com/egoist/mygo"
	"github.com/egoist/mygo/protocol"
)

//go:embed all:studio
var studioFS embed.FS

func main() {
	resourcesDir, err := mygo.App.Path(mygo.PathResources)
	if err != nil {
		log.Fatal(err)
	}
	userDataDir, err := mygo.App.Path(mygo.PathUserData)
	if err != nil {
		log.Fatal(err)
	}

	srv := newAppServer(studioFS, resourcesDir, userDataDir)
	if err := srv.init(); err != nil {
		log.Fatal(err)
	}
	// Replace MyGo's default mygo:// frontend handler: the same origin serves
	// the frontend, local assets, exported images and the /api endpoints.
	if err := protocol.Handle("mygo", srv); err != nil {
		log.Fatal(err)
	}
	if err := protocol.SetBodyLimits(protocol.BodyLimits{
		MaxRequestBodyBytes:         64 << 20,
		MaxInFlightRequestBodyBytes: 256 << 20,
	}); err != nil {
		log.Fatal(err)
	}

	mygo.App.WhenReady(func() {
		if mcp, err := startMCPServer(srv); err != nil {
			log.Printf("MCP server unavailable: %v", err)
		} else {
			srv.mcp = mcp
		}
		opts := mygo.WindowOptions{
			Title:           "Orbit Studio",
			URL:             "/",
			Width:           1440,
			Height:          900,
			MinWidth:        960,
			MinHeight:       600,
			StateKey:        "main",
			Hidden:          true,
			BackgroundColor: "#f4f1ea",
		}
		// Center on the primary display so the first launch is visible even
		// with extra displays arranged at negative coordinates.
		if d := mygo.Screen.PrimaryDisplay(); d.WorkArea.Width > 0 && d.WorkArea.Height > 0 {
			wa := d.WorkArea
			w := min(opts.Width, wa.Width)
			h := min(opts.Height, wa.Height)
			opts.Width, opts.Height = w, h
			opts.Position = &mygo.Point{
				X: wa.X + max(0, (wa.Width-w)/2),
				Y: wa.Y + max(0, (wa.Height-h)/2),
			}
		}
		win := mygo.NewWindow(opts)
		srv.setMainWindow(win)
		win.OnReadyToShow(win.Show)
		win.OnClosed(func() {
			// Let any in-flight hidden render finish/abort quickly.
			srv.closeRenderWindows()
		})
		win.Page().OnWillDownload(func(e *mygo.DownloadEvent) {
			debugf("will download url=%s name=%s path=%s", e.URL, e.SuggestedName, e.Path)
		})
		win.Page().OnDownloadDone(func(d *mygo.Download) {
			debugf("download done path=%s err=%v", d.Path, d.Err)
		})
		if dir := os.Getenv("ORBIT_LOG_DIR"); dir != "" {
			f, err := os.OpenFile(filepath.Join(dir, "page.log"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
			if err == nil {
				defer f.Close()
				win.Page().OnConsoleMessage(func(m mygo.ConsoleMessage) {
					f.WriteString("[" + string(m.Level) + "] " + m.Text + " (" + m.URL + ")\n")
				})
			}
		}
	})
	mygo.App.OnWillQuit(func(e *mygo.QuitEvent) {
		srv.shutdown()
	})
	mygo.App.OnQuit(func() {
		srv.shutdown()
	})
	if err := mygo.App.Run(); err != nil {
		log.Fatal(err)
	}
	srv.shutdown()
}
