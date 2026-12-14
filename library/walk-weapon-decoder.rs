// SPDX-License-Identifier: GPL-3.0-or-later
// Small research adapter for SixNG 0.38.1 (GPL-3.0-only), commit
// fc396114928b9ba925a7e0dae4bd19fa7f37f580. The linked decoder is not bundled.
// Copy into sixng-core/examples/frlib_batch.rs and build with:
// cargo build -p sixng-core --example frlib_batch --no-default-features --locked
use std::{fs, path::Path};
use serde_json::{json, Value};
fn weapon_aliases(v: &mut Value) {
    match v {
        Value::Array(a) => for child in a { weapon_aliases(child); },
        Value::Object(o) => {
            for child in o.values_mut() { weapon_aliases(child); }
            // These are case-sensitive schema-field hashes. Keep the raw keys too.
            for name in ["Options", "Condition", "Expressions", "Mods", "WeaponType", "Expression", "Mod", "ElementSlot", "Surface", "Features", "Name", "Entries", "Spec", "Elements", "SlotId", "Element", "Slot", "WeatheringLevel"] {
                let hash = format!("{:08x}", sixng_core::names::joaat_exact(name));
                if !o.contains_key(name) { if let Some(value) = o.get(&hash).cloned() { o.insert(name.to_owned(), value); } }
            }
        },
        _ => {}
    }
}
fn main() -> anyhow::Result<()> {
    let args: Vec<String> = std::env::args().collect();
    let manifest: Value = serde_json::from_slice(&fs::read(&args[1])?)?;
    let base = Path::new(&args[1]).parent().unwrap();
    let out = Path::new(&args[2]);
    fs::create_dir_all(out)?;
    let mut families = Vec::new();
    let mut summary = Vec::new();
    for record in manifest["records"].as_array().unwrap() {
        let raw = fs::read(base.join(record["raw"].as_str().unwrap()))?;
        let p = sixng_core::pso::parse(&raw).ok_or_else(|| anyhow::anyhow!("Invalid LSCH PSO: {}", record["path"]))?;
        let mut doc = p.to_json();
        anyhow::ensure!(!doc["root"].is_null(), "Missing root: {}", record["path"]);
        doc["schema"] = serde_json::to_value(&p.structs)?;
        doc["blocks"] = json!(p.blocks.iter().map(|(h,n,_)| (format!("{h:08x}"), n)).collect::<Vec<_>>());
        doc["source"] = record["path"].clone();
        let hash = record["hash"].as_str().unwrap();
        fs::write(out.join(format!("{hash}.json")), serde_json::to_vec(&doc)?)?;
        if record["kind"] == "weapon_family" { let mut normalized = doc.clone(); weapon_aliases(&mut normalized); families.push(normalized); }
        summary.push(json!({"hash":hash,"root":doc["root"]["_struct"],"structs":p.structs.len(),"blocks":p.blocks.len()}));
    }
    let catalog = sixng_core::weapon::WeaponCatalog::from_pso_jsons(families.iter());
    fs::write(out.join("weapon-catalog.json"), serde_json::to_vec(&catalog)?)?;
    fs::write(out.join("decoded-summary.json"), serde_json::to_vec(&summary)?)?;
    println!("Decoded {} resources; rebuilt {} weapon families from raw metadata.", summary.len(), catalog.families.len());
    Ok(())
}
