#include <megaapi.h>

// Link-time compatibility check only. This function is not called and does not
// authenticate, access an account, or transfer files.
void lovaMegaSdkLinkCheck(mega::MegaApi* api) {
    if (api == nullptr) return;
    mega::MegaNode* root = api->getRootNode();
    if (root != nullptr) {
        (void)root->getName();
        delete root;
    }
}

int main() {
    return 0;
}
