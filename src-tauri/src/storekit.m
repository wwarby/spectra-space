#import <Foundation/Foundation.h>
#import <StoreKit/StoreKit.h>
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

- (void)productsRequest:(SKProductsRequest *)request didReceiveResponse:(SKProductsResponse *)response {
    NSArray *myProducts = response.products;
    for (SKProduct *product in myProducts) {
        NSLog(@"SpectraSpace: Found Product: %@ %@", product.productIdentifier, product.localizedTitle);
    }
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
    NSLog(@"SpectraSpace: Starting purchase for %@", prodId);
    
    NSSet *productIdentifiers = [NSSet setWithObject:prodId];
    SKProductsRequest *productsRequest = [[SKProductsRequest alloc] initWithProductIdentifiers:productIdentifiers];
    productsRequest.delegate = g_observer;
    [productsRequest start];
    
    SKMutablePayment *payment = [[SKMutablePayment alloc] init];
    payment.productIdentifier = prodId;
    [[SKPaymentQueue defaultQueue] addPayment:payment];
}

void storekit_restore_purchases(void) {
    if (g_observer == nil) {
        NSLog(@"SpectraSpace: Error: StoreKit not initialized!");
        return;
    }
    NSLog(@"SpectraSpace: Restoring purchases");
    [[SKPaymentQueue defaultQueue] restoreCompletedTransactions];
}
