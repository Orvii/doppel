//! Pencere ve eylem tiplerini IPC ile MCP aynı sözleşmeden alır.
use anyhow::{Result, ensure};
use rmcp::schemars::{self, JsonSchema};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, JsonSchema, Clone, Debug, PartialEq)]
#[serde(tag = "op", rename_all = "lowercase", deny_unknown_fields)]
pub enum Action {
    Click { target: usize },
    Select { target: usize },
    Type { target: usize, text: String },
}

impl Action {
    pub fn hedef(&self) -> (usize, &'static str) {
        match self {
            Self::Click { target } => (*target, "click"),
            Self::Select { target } => (*target, "select"),
            Self::Type { target, .. } => (*target, "type"),
        }
    }
    pub fn dogrula(&self, satirlar: &[Row]) -> Result<()> {
        let (id, op) = self.hedef();
        ensure!(
            satirlar
                .get(id)
                .is_some_and(|r| r.actions.iter().any(|a| a == op)),
            "Unknown or unsupported target {id}"
        );
        if let Self::Type { text, .. } = self {
            ensure!(
                !text.is_empty() && text.chars().count() <= 1000 && !text.contains('\0'),
                "Invalid text"
            );
        }
        Ok(())
    }
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Window {
    pub pid: u32,
    pub window: String,
    pub title: String,
}

#[derive(Serialize, Deserialize, PartialEq, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Row {
    pub path: String,
    pub role: String,
    pub name: String,
    pub text: String,
    pub selected: bool,
    pub actions: Vec<String>,
    pub depth: usize,
}

#[derive(Clone, Serialize, Deserialize, JsonSchema, Debug)]
#[serde(deny_unknown_fields)]
pub struct Gorev {
    pub snapshot: String,
    pub template: String,
    pub expected: String,
    #[serde(default)]
    pub value: Option<String>,
}
impl Gorev {
    pub fn doldur(&self, sablon: &str) -> String {
        sablon.replace("{value}", self.value.as_deref().unwrap_or(""))
    }
    pub fn dogrula(&self) -> Result<()> {
        ensure!(
            !self.template.trim().is_empty() && self.template.chars().count() <= 1000,
            "Invalid task"
        );
        ensure!(
            self.template.contains("{value}") == self.value.is_some()
                && (!self.expected.contains("{value}") || self.value.is_some()),
            "Template and value do not match"
        );
        if let Some(deger) = &self.value {
            ensure!(
                !deger.trim().is_empty() && deger.chars().count() <= 1000,
                "Invalid value"
            );
        }
        ensure!(
            (2..=300).contains(&self.expected.trim().chars().count())
                && !self.expected.replace("{value}", "").trim().is_empty(),
            "Expected result must include a status label"
        );
        Ok(())
    }
}

pub fn metin(satirlar: &[Row]) -> String {
    satirlar.iter().enumerate().map(|(i,r)| {
        let bilgi=serde_json::json!({"role":r.role,"name":r.name,"text":r.text,"selected":r.selected,"actions":r.actions});
        format!("{}[{i}] {bilgi}","  ".repeat(r.depth))
    }).collect::<Vec<_>>().join("\n")
}
