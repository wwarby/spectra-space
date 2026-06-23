fn main() {
    #[cfg(target_os = "macos")]
    {
        cc::Build::new()
            .file("src/storekit.m")
            .compile("storekit_bridge");
        println!("cargo:rustc-link-lib=framework=StoreKit");
        println!("cargo:rerun-if-changed=src/storekit.m");
    }
    tauri_build::build();
}
