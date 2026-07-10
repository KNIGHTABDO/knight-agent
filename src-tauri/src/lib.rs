mod pty;
mod session;

use pty::PtyManager;
use serde::Serialize;
use std::sync::Arc;
use tauri::{AppHandle, Manager, State};

type Mgr<'a> = State<'a, Arc<PtyManager>>;

#[tauri::command]
fn spawn_pty(
    app: AppHandle,
    mgr: Mgr,
    id: String,
    cwd: String,
    shell: Option<String>,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    mgr.inner().spawn(app, id, cwd, shell, cols, rows)
}

#[tauri::command]
fn write_pty(mgr: Mgr, id: String, data: String) -> Result<(), String> {
    mgr.write(&id, &data)
}

#[tauri::command]
fn resize_pty(mgr: Mgr, id: String, cols: u16, rows: u16) -> Result<(), String> {
    mgr.resize(&id, cols, rows)
}

#[tauri::command]
fn kill_pty(mgr: Mgr, id: String) -> Result<(), String> {
    mgr.kill(&id)
}

#[derive(Serialize)]
struct AgentInfo {
    name: String,
    path: String,
}

#[tauri::command]
fn detect_agents() -> Vec<AgentInfo> {
    ["claude", "grok", "codex", "gemini", "aider"]
        .iter()
        .filter_map(|name| {
            pty::which(name).map(|p| AgentInfo {
                name: name.to_string(),
                path: p.display().to_string(),
            })
        })
        .collect()
}

#[tauri::command]
fn save_session(app: AppHandle, json: String) -> Result<(), String> {
    session::save(&app, json)
}

#[tauri::command]
fn load_session(app: AppHandle) -> Result<Option<String>, String> {
    session::load(&app)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(Arc::new(PtyManager::default()))
        .invoke_handler(tauri::generate_handler![
            spawn_pty,
            write_pty,
            resize_pty,
            kill_pty,
            detect_agents,
            save_session,
            load_session
        ])
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                if let Some(mgr) = window.app_handle().try_state::<Arc<PtyManager>>() {
                    mgr.kill_all();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
