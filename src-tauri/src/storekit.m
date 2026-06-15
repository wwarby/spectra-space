#import <Foundation/Foundation.h>
#import <StoreKit/StoreKit.h>
#import <CoreServices/CoreServices.h>
#import "storekit.h"

typedef void (*RustStoreKitCallback)(const char* event, const char* payload);

static RustStoreKitCallback g_rust_callback = NULL;

@interface StoreKitObserver : NSObject <SKPaymentTransactionObserver, SKProductsRequestDelegate>
@end

@implementation StoreKitObserver

- (void)paymentQueue:(SKPaymentQueue *)queue updatedTransactions:(NSArray<SKPaymentTransaction *> *)transactions {
    for (SKPaymentTransaction *transaction in transactions) {
        switch (transaction.transactionState) {
            case SKPaymentTransactionStatePurchased:
                if (g_rust_callback) {
                    g_rust_callback("purchased", [transaction.payment.productIdentifier UTF8String]);
                }
                [queue finishTransaction:transaction];
                break;
            case SKPaymentTransactionStateRestored:
                if (g_rust_callback) {
                    g_rust_callback("restored", [transaction.originalTransaction.payment.productIdentifier UTF8String]);
                }
                [queue finishTransaction:transaction];
                break;
            case SKPaymentTransactionStateFailed:
                if (g_rust_callback) {
                    NSString *errorMsg = transaction.error.localizedDescription ?: @"Unknown error";
                    g_rust_callback("failed", [errorMsg UTF8String]);
                }
                [queue finishTransaction:transaction];
                break;
            case SKPaymentTransactionStateDeferred:
                if (g_rust_callback) {
                    g_rust_callback("deferred", [transaction.payment.productIdentifier UTF8String]);
                }
                break;
            case SKPaymentTransactionStatePurchasing:
                break;
        }
    }
}

- (void)paymentQueueRestoreCompletedTransactionsFinished:(SKPaymentQueue *)queue {
    if (g_rust_callback) {
        g_rust_callback("restore_finished", "");
    }
}

- (void)paymentQueue:(SKPaymentQueue *)queue restoreCompletedTransactionsFailedWithError:(NSError *)error {
    if (g_rust_callback) {
        NSString *errorMsg = error.localizedDescription ?: @"Unknown restore error";
        g_rust_callback("restore_failed", [errorMsg UTF8String]);
    }
}

static NSString* g_pending_purchase_id = nil;

- (void)productsRequest:(SKProductsRequest *)request didReceiveResponse:(SKProductsResponse *)response {
    NSArray *myProducts = response.products;
    SKProduct *targetProduct = nil;
    
    for (SKProduct *product in myProducts) {
        NSLog(@"SpectraSpace: Found Product: %@ %@", product.productIdentifier, product.localizedTitle);
        if (g_pending_purchase_id && [product.productIdentifier isEqualToString:g_pending_purchase_id]) {
            targetProduct = product;
        }
    }
    
    if (targetProduct) {
        NSLog(@"SpectraSpace: Product found, initiating payment queue...");
        SKPayment *payment = [SKPayment paymentWithProduct:targetProduct];
        [[SKPaymentQueue defaultQueue] addPayment:payment];
    } else {
        NSLog(@"SpectraSpace: Error: Product %@ not found in App Store Connect response.", g_pending_purchase_id);
        if (g_rust_callback) {
            g_rust_callback("failed", "Product not found in App Store Connect");
        }
    }
    g_pending_purchase_id = nil;
}

- (void)request:(SKRequest *)request didFailWithError:(NSError *)error {
    NSLog(@"SpectraSpace: StoreKit request failed: %@", error.localizedDescription);
    if (g_rust_callback) {
        g_rust_callback("failed", [error.localizedDescription UTF8String]);
    }
    g_pending_purchase_id = nil;
}

@end

static StoreKitObserver* g_observer = nil;

void storekit_init(RustStoreKitCallback callback) {
    g_rust_callback = callback;
    if (g_observer == nil) {
        g_observer = [[StoreKitObserver alloc] init];
        [[SKPaymentQueue defaultQueue] addTransactionObserver:g_observer];
        NSLog(@"SpectraSpace: StoreKit observer registered");
    }
}

void storekit_purchase(const char* product_id) {
    if (g_observer == nil) {
        NSLog(@"SpectraSpace: Error: StoreKit not initialized!");
        return;
    }
    
    NSString *prodId = [NSString stringWithUTF8String:product_id];
    NSLog(@"SpectraSpace: Starting purchase request for %@", prodId);
    
    g_pending_purchase_id = prodId;
    
    NSSet *productIdentifiers = [NSSet setWithObject:prodId];
    SKProductsRequest *productsRequest = [[SKProductsRequest alloc] initWithProductIdentifiers:productIdentifiers];
    productsRequest.delegate = g_observer;
    [productsRequest start];
}

void storekit_restore_purchases(void) {
    if (g_observer == nil) {
        NSLog(@"SpectraSpace: Error: StoreKit not initialized!");
        return;
    }
    NSLog(@"SpectraSpace: Restoring purchases");
    [[SKPaymentQueue defaultQueue] restoreCompletedTransactions];
}

const char* get_macos_extension_kind(const char* ext) {
    @autoreleasepool {
        NSString *extension = [NSString stringWithUTF8String:ext];
        CFStringRef kindString = NULL;
        OSStatus status = LSCopyKindStringForTypeInfo(0, 0, (__bridge CFStringRef)extension, &kindString);
        if (status == noErr && kindString != NULL) {
            NSString *nsKind = (__bridge_transfer NSString *)kindString;
            return strdup([nsKind UTF8String]); // Caller in Rust must free this pointer
        }
        return NULL;
    }
}
