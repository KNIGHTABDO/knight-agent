use base64::{engine::general_purpose::STANDARD as B64, Engine};
use portable_pty::{native_pty_system, Child, CommandBuilder, MasterPty, PtySize};
use serde::Serialize;
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter};

pub struct PtySession {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
}

#[derive(Default)]
pub struct PtyManager {
    sessions: Mutex<HashMap<String, PtySession>>,
}

#[derive(Clone, Serialize)]
struct PtyOutput {
    id: String,
    data: String, // base64
}

#[derive(Clone, Serialize)]
struct PtyExit {
    id: String,
    code: Option<u32>,
}

impl PtyManager {
    pub fn spawn(
        self: &Arc<Self>,
        app: AppHandle,
        id: String,
        cwd: String,
        shell: Option<String>,
        cols: u16,
        rows: u16,
    ) -> Result<(), String> {
        let pty_system = native_pty_system();
        let pair = pty_system
            .openpty(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("openpty failed: {e}"))?;

        let shell = shell.unwrap_or_else(default_shell);
        let mut cmd = CommandBuilder::new(&shell);
        cmd.cwd(&cwd);
        // ConPTY needs TERM unset on Windows; keep env inherited otherwise.

        let child = pair
            .slave
            .spawn_command(cmd)
            .map_err(|e| format!("spawn '{shell}' in '{cwd}' failed: {e}"))?;
        drop(pair.slave);

        let mut reader = pair
            .master
            .try_clone_reader()
            .map_err(|e| format!("clone reader failed: {e}"))?;
        let writer = pair
            .master
            .take_writer()
            .map_err(|e| format!("take writer failed: {e}"))?;

        self.sessions.lock().unwrap().insert(
            id.clone(),
            PtySession {
                master: pair.master,
                writer,
                child,
            },
        );

        // Reader thread: stream output as base64 chunks, emit exit when EOF.
        let mgr = Arc::clone(self);
        let rid = id.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 8192];
            loop {
                match reader.read(&mut buf) {
                    Ok(0) | Err(_) => break,
                    Ok(n) => {
                        let _ = app.emit(
                            &format!("pty-output:{rid}"),
                            PtyOutput {
                                id: rid.clone(),
                                data: B64.encode(&buf[..n]),
                            },
                        );
                    }
                }
            }
            let code = {
                let mut sessions = mgr.sessions.lock().unwrap();
                sessions
                    .remove(&rid)
                    .and_then(|mut s| s.child.wait().ok().map(|st| st.exit_code()))
            };
            let _ = app.emit(&format!("pty-exit:{rid}"), PtyExit { id: rid.clone(), code });
        });

        Ok(())
    }

    pub fn write(&self, id: &str, data_b64: &str) -> Result<(), String> {
        let bytes = B64.decode(data_b64).map_err(|e| format!("bad base64: {e}"))?;
        let mut sessions = self.sessions.lock().unwrap();
        let s = sessions.get_mut(id).ok_or_else(|| format!("no pty '{id}'"))?;
        s.writer.write_all(&bytes).map_err(|e| format!("write failed: {e}"))?;
        s.writer.flush().map_err(|e| format!("flush failed: {e}"))
    }

    pub fn resize(&self, id: &str, cols: u16, rows: u16) -> Result<(), String> {
        let sessions = self.sessions.lock().unwrap();
        let s = sessions.get(id).ok_or_else(|| format!("no pty '{id}'"))?;
        s.master
            .resize(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("resize failed: {e}"))
    }

    pub fn kill(&self, id: &str) -> Result<(), String> {
        let mut sessions = self.sessions.lock().unwrap();
        if let Some(mut s) = sessions.remove(id) {
            let _ = s.child.kill();
        }
        Ok(())
    }

    pub fn kill_all(&self) {
        let mut sessions = self.sessions.lock().unwrap();
        for (_, s) in sessions.iter_mut() {
            let _ = s.child.kill();
        }
        sessions.clear();
    }
}

pub fn default_shell() -> String {
    if cfg!(windows) {
        // Prefer pwsh if on PATH, else Windows PowerShell.
        if which("pwsh.exe").is_some() {
            "pwsh.exe".into()
        } else {
            "powershell.exe".into()
        }
    } else {
        std::env::var("SHELL").unwrap_or_else(|_| "bash".into())
    }
}

pub fn which(name: &str) -> Option<std::path::PathBuf> {
    let path = std::env::var_os("PATH")?;
    let exts: Vec<String> = if cfg!(windows) {
        std::env::var("PATHEXT")
            .unwrap_or_else(|_| ".EXE;.CMD;.BAT;.PS1".into())
            .split(';')
            .map(|s| s.to_lowercase())
            .collect()
    } else {
        vec![String::new()]
    };
    for dir in std::env::split_paths(&path) {
        let base = dir.join(name);
        if base.is_file() {
            return Some(base);
        }
        if cfg!(windows) && std::path::Path::new(name).extension().is_none() {
            for ext in &exts {
                let candidate = dir.join(format!("{name}{ext}"));
                if candidate.is_file() {
                    return Some(candidate);
                }
            }
        }
    }
    None
}
