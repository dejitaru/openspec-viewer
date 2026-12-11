use serde::ser::SerializeStruct;
use serde::{Serialize, Serializer};

/// Error type returned by every Tauri command.
///
/// It serializes to `{ "kind": "...", "message": "..." }` so the frontend can
/// branch on `kind` instead of parsing human-readable text.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("{0}")]
    Io(#[from] std::io::Error),
    #[error("invalid JSON: {0}")]
    Json(#[from] serde_json::Error),
    #[error("file watcher failed: {0}")]
    Watcher(#[from] notify::Error),
    #[error("invalid change folder: {0:?}")]
    InvalidChangeFolder(String),
    #[error("change folder escapes the changes directory: {0:?}")]
    PathEscape(String),
    #[error("change folder not found: {0:?}")]
    ChangeNotFound(String),
    #[error("app data directory unavailable: {0}")]
    AppDir(String),
    #[error("internal state lock poisoned")]
    LockPoisoned,
}

impl AppError {
    /// Stable, machine-readable identifier for the error variant.
    pub fn kind(&self) -> &'static str {
        match self {
            AppError::Io(e) if e.kind() == std::io::ErrorKind::NotFound => "notFound",
            AppError::Io(e) if e.kind() == std::io::ErrorKind::PermissionDenied => {
                "permissionDenied"
            }
            AppError::Io(_) => "io",
            AppError::Json(_) => "json",
            AppError::Watcher(_) => "watcher",
            AppError::InvalidChangeFolder(_) => "invalidChangeFolder",
            AppError::PathEscape(_) => "pathEscape",
            AppError::ChangeNotFound(_) => "changeNotFound",
            AppError::AppDir(_) => "appDir",
            AppError::LockPoisoned => "internal",
        }
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("AppError", 2)?;
        s.serialize_field("kind", self.kind())?;
        s.serialize_field("message", &self.to_string())?;
        s.end()
    }
}

pub type AppResult<T> = Result<T, AppError>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_kind_and_message() {
        let err = AppError::PathEscape("../x".into());
        let json = serde_json::to_value(&err).unwrap();
        assert_eq!(json["kind"], "pathEscape");
        assert_eq!(
            json["message"],
            "change folder escapes the changes directory: \"../x\""
        );
    }

    #[test]
    fn io_not_found_gets_its_own_kind() {
        let err: AppError = std::io::Error::from(std::io::ErrorKind::NotFound).into();
        assert_eq!(err.kind(), "notFound");
        let err: AppError = std::io::Error::other("boom").into();
        assert_eq!(err.kind(), "io");
    }
}
