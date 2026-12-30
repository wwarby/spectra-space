#import <Foundation/Foundation.h>
#import <CoreServices/CoreServices.h>

// Returns the localised Finder "Kind" for a file extension, or NULL.
// The caller must free() the result.
char *get_macos_extension_kind(const char *ext) {
    @autoreleasepool {
        NSString *extension = [NSString stringWithUTF8String:ext];
        if (extension == nil) return NULL;
        CFStringRef kind = NULL;
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
        OSStatus status = LSCopyKindStringForTypeInfo(0, 0, (__bridge CFStringRef)extension, &kind);
#pragma clang diagnostic pop
        if (status != noErr || kind == NULL) return NULL;
        NSString *result = (__bridge_transfer NSString *)kind;
        return strdup(result.UTF8String);
    }
}

// Reads volume capacity including purgeable space, as Finder reports it.
bool get_macos_disk_space(const char *path, uint64_t *total, uint64_t *available) {
    @autoreleasepool {
        NSString *string = [NSString stringWithUTF8String:path];
        if (string == nil) return false;
        NSURL *url = [NSURL fileURLWithPath:string];
        NSDictionary *values = [url resourceValuesForKeys:@[
            NSURLVolumeTotalCapacityKey,
            NSURLVolumeAvailableCapacityForImportantUsageKey
        ] error:nil];
        NSNumber *totalValue = values[NSURLVolumeTotalCapacityKey];
        NSNumber *availableValue = values[NSURLVolumeAvailableCapacityForImportantUsageKey];
        if (totalValue == nil || availableValue == nil) return false;
        *total = totalValue.unsignedLongLongValue;
        *available = availableValue.unsignedLongLongValue;
        return true;
    }
}

// Returns the person's preferred languages, one tag per line, or NULL.
// The caller must free() the result.
char *get_macos_preferred_languages(void) {
    @autoreleasepool {
        NSString *list = [NSLocale.preferredLanguages componentsJoinedByString:@"\n"];
        return list == nil ? NULL : strdup(list.UTF8String);
    }
}
