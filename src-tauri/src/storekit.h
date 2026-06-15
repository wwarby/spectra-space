#ifndef STOREKIT_H
#define STOREKIT_H

void storekit_init(void (*callback)(const char* event, const char* payload));
void storekit_purchase(const char* product_id);
void storekit_restore_purchases(void);
const char* get_macos_extension_kind(const char* ext);

#endif
