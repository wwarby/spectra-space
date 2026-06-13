fn main() {
    #[cfg(target_os = "macos")]
    {
        cc::Build::new()
            .file("src/storekit.m")
            .compile("storekit_bridge");
        println!("cargo:rustc-link-lib=framework=StoreKit");
    }
    tauri_build::build();
}
