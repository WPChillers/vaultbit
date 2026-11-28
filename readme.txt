=== VaultBit ===
Contributors: wpchillers
Tags: google drive, file manager, gallery, file browser, google drive gallery
Requires at least: 6.0
Tested up to: 7.0
Stable tag: 1.1.1
Requires PHP: 7.4
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Connect your Google Drive to WordPress. Display files, folders, and images as galleries or file browsers.

== Description ==

VaultBit is a WordPress plugin that connects your Google Drive account to your WordPress site. Once connected, you can display your Drive files and folders as beautiful image galleries or interactive file browsers — without any coding.

VaultBit uses your own Google Cloud credentials — your Client ID and Client Secret stay on your server. No third-party middleware is involved. Everything happens directly between your WordPress site and Google.

**How it works:**
1. Create a free Google Cloud project and get your Client ID & Secret (our step-by-step guide makes this easy)
2. Enter your credentials in the VaultBit Connect page
3. Connect your Google Drive with one click
4. Choose a folder and display it on any page using a Gutenberg block or shortcode

**Features:**
* Google Drive OAuth 2.0 connection using your own Google Cloud credentials
* Image Gallery — display images from a Drive folder
* File Browser — browse and download files from a Drive folder
* Gutenberg Block — Gallery block for the block editor
* Gutenberg Block — File Browser block for the block editor
* Shortcode support — `[vaultbit_gallery]` and `[vaultbit_browser]`
* Grid and List view toggle
* Secure image proxy — serves Drive images without exposing private URLs
* Popup OAuth flow — connect without leaving the admin page
* Disconnect Only or Full Reset options

**Privacy & Security:**
VaultBit uses Google OAuth 2.0 with your own Google Cloud credentials. Your Client ID and Client Secret are stored securely in your own WordPress database — they never leave your server. No third-party services are involved in the authentication process.

== External services ==

This plugin connects to Google APIs to authenticate your Google account and read files from your Google Drive. These services are required for the plugin to function.

**Google OAuth 2.0** (accounts.google.com, oauth2.googleapis.com)
Used to authenticate the WordPress site administrator's Google account via OAuth 2.0. When you click "Connect Google Drive", you are redirected to Google's authorization page. After you approve access, Google sends an authorization code back to your WordPress site, which is exchanged for access and refresh tokens. The tokens are stored in your WordPress database. Data sent: OAuth client ID, client secret, authorization code, and refresh token (during token refresh). Sent when: connecting or reconnecting Google Drive, and when access tokens expire.
Terms of Service: https://policies.google.com/terms
Privacy Policy: https://policies.google.com/privacy

**Google Drive API** (googleapis.com, drive.google.com)
Used to list folders and files, fetch image thumbnails, and download files from the Google Drive account you connected. Data sent: OAuth access token (in the Authorization header) and API query parameters (folder IDs, file IDs). Sent when: browsing folders in the admin, rendering galleries or file browsers on the frontend, loading image thumbnails, or downloading files.
Terms of Service: https://policies.google.com/terms
Privacy Policy: https://policies.google.com/privacy

**Google User Info API** (googleapis.com/oauth2/v3/userinfo)
Used to display the connected Google account name, email, and profile picture on the VaultBit Connect page in the WordPress admin. Data sent: OAuth access token (in the Authorization header). Sent when: viewing the Connect page while Google Drive is connected.
Terms of Service: https://policies.google.com/terms
Privacy Policy: https://policies.google.com/privacy

No other third-party or external services are used.

== Source Code ==

Human-readable source code for all compiled JavaScript and CSS is included in this plugin:

* `admin/app/src/` — React admin settings app (compiled to `admin/app/build/`)
* `blocks/gallery/src/` — Gallery Gutenberg block (compiled to `blocks/gallery/build/`)
* `blocks/file-browser/src/` — File Browser Gutenberg block (compiled to `blocks/file-browser/build/`)

Public repository: https://github.com/wpchillers/vaultbit

**Building from source:**

Admin app — run from the `admin/app` directory:
`npm install` then `npm run build`

Gutenberg blocks — run from the plugin root directory:
`npm install` then `npm run build`

Both use `@wordpress/scripts` (webpack). Run `npm run start` for development with hot reload.

== Installation ==

1. Upload the `vaultbit` folder to the `/wp-content/plugins/` directory, or install directly from the WordPress plugin repository.
2. Activate the plugin through the **Plugins** menu in WordPress.
3. Go to **VaultBit** in the WordPress admin menu.
4. Follow the Connect page instructions to set up your Google Cloud credentials.
5. Click **Connect Google Drive** to authorize with your Google Account.
6. Choose your display mode (Block or Shortcode).
7. Add the VaultBit Gallery or File Browser block to any page, or use the shortcodes.

== Frequently Asked Questions ==

= Why is the plugin called "VaultBit"? =

"VaultBit" is an original, invented name — not an abbreviation of "Drive" or "Google Drive." It was chosen as a distinct brand identity for this WordPress plugin. The plugin clearly describes its purpose in its full name and description ("Connect Google Drive to WordPress") and does not claim affiliation with Google. Google Drive is referenced only to describe the integration, which is standard practice for third-party connector plugins.

= Is my Google account data safe? =
Yes. VaultBit uses your own Google Cloud credentials — your Client ID and Client Secret are stored only in your WordPress database and never leave your server. No third-party services are involved in authentication. VaultBit only requests read-only access to your Drive files.

= Do I need a Google Cloud account? =
Yes, you need a free Google Cloud account to create your OAuth credentials. Our step-by-step setup guide walks you through the entire process in about 10 minutes.

= Do my site visitors need a Google account? =
No. Only the WordPress site administrator needs to connect a Google account. Visitors can view galleries and browse files without any Google login.

= What display modes are available? =
VaultBit supports two display modes — Block mode (Gutenberg blocks) and Shortcode mode. You can choose your preferred mode from the Connect page.

= What are the available shortcodes? =
* Gallery: `[vaultbit_gallery folder_id="YOUR_FOLDER_ID"]`
* File Browser: `[vaultbit_browser folder_id="YOUR_FOLDER_ID"]`

= Does VaultBit store my Drive files on my server? =
No. Files are accessed in real time from Google Drive and served through a secure proxy. Nothing is stored on your server.

= Which external services does VaultBit use? =
VaultBit connects only to Google's official APIs. See the **External services** section above for full details including terms of service and privacy policy links.

== Screenshots ==

1. Connect page — set up your Google Cloud credentials and connect your Google Drive
2. Folder browser — browse your Drive folders in grid or list view
3. Gallery block — display images from Google Drive
4. File browser — browse and download files from Google Drive
5. Frontend gallery — image gallery on your WordPress site

== Changelog ==

= 1.1.1 =
* Fixed: Public REST API endpoints now validate folder/file access against published shortcode/block content
* Fixed: OAuth popup callback now uses wp_enqueue_script instead of inline script
* Fixed: Shortcode warning messages are now properly escaped
* Added: External services documentation with Google Terms of Service and Privacy Policy links
* Added: Source code documentation and build instructions in readme

= 1.1.0 =
* Changed: Architecture update — users now provide their own Google Cloud credentials (no middleware)
* Changed: OAuth flow updated — direct Google API, no third-party server involved
* Added: Popup OAuth flow for smoother connection experience
* Added: Disconnect Only / Full Reset options
* Added: Deactivate modal on Plugins page with cleanup options
* Fixed: Token refresh now works directly via Google API

= 1.0.0 =
* Initial release
* Google Drive OAuth 2.0 connection
* Image Gallery module
* File Browser module
* Gutenberg Gallery block
* Gutenberg File Browser block
* Shortcode support
* Grid and List view toggle
* Secure image proxy

== Upgrade Notice ==

= 1.1.1 =
Security and compliance improvements for WordPress.org guidelines. Recommended update.

= 1.1.0 =
Architecture update — you will need to set up your own Google Cloud credentials after updating. See the Connect page for instructions.

= 1.0.0 =
Initial release of VaultBit.
