fn main() {
    cc::Build::new()
        .file("src/macos.m")
        .flag("-fobjc-arc")
        .compile("macos_bridge");
    println!("cargo:rustc-link-lib=framework=Foundation");
    println!("cargo:rustc-link-lib=framework=CoreServices");
    println!("cargo:rerun-if-changed=src/macos.m");
    tauri_build::build();
}
