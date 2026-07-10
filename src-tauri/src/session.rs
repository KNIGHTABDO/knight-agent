use std::fs;
use tauri::{AppHandle, Manager};

fn session_path(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("no app data dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("create app data dir failed: {e}"))?;
    Ok(dir.join("session.json"))
}

pub fn save(app: &AppHandle, json: String) -> Result<(), String> {
    let path = session_path(app)?;
    fs::write(&path, json).map_err(|e| format!("write {} failed: {e}", path.display()))
}

pub fn load(app: &AppHandle) -> Result<Option<String>, String> {
    let path = session_path(app)?;
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(&path)
        .map(Some)
        .map_err(|e| format!("read {} failed: {e}", path.display()))
}
