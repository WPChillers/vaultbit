=== VaultBit for Google Drive ===
Contributors: wpchillers
Tags: google drive, file manager, gallery, file browser, google drive gallery
Requires at least: 6.0
Tested up to: 7.1
Stable tag: 1.1.1
Requires PHP: 7.4
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Connect your Google Drive to WordPress. Display files, folders, and images as galleries or file browsers.

== Description ==

VaultBit connects your Google Drive account to your WordPress site. Once connected, you can display your Drive files and folders as image galleries or interactive file browsers, without any coding.

VaultBit uses your own Google Cloud credentials. Your Client ID and Client Secret are stored in your own WordPress database and are sent only to Google. Everything happens directly between your WordPress site and Google.

**How it works:**

1. Create a free Google Cloud project and get your Client ID and Client Secret (our step-by-step guide makes this easy)
2. Enter your credentials on the VaultBit Connect page
3. Connect your Google Drive with one click
4. Choose a folder and display it on any page using a Gutenberg block or a shortcode

**Features:**

* Google Drive OAuth 2.0 connection using your own Google Cloud credentials
* Read-only access to your Drive (drive.readonly scope)
* Image Gallery: display the images of a Drive folder, with lightbox
* File Browser: let visitors browse subfolders and download files from a Drive folder
* Gutenberg blocks for the Gallery and the File Browser
* Shortcodes: `[vaultbit_gallery]` and `[vaultbit_browser]`
* Grid and List view toggle
* Secure proxy: Drive images and downloads are served through your site, so private Drive URLs are never exposed
* Signed access links: visitors can only reach files inside the folders you selected
* Popup OAuth flow: connect without leaving the admin page
* Disconnect Only or Full Reset options

**Privacy and security:**

VaultBit uses Google OAuth 2.0 with your own Google Cloud credentials. Your credentials and tokens are stored in your WordPress database and are sent only to Google. No services other than Google are involved. VaultBit does not store copies of your Drive files on your server. It never edits or deletes your Drive files and never changes their sharing settings in Google Drive. Files inside the folders you select are shown on your site, where visitors can view and download them.

== External services ==

This plugin connects to Google services to authenticate your Google account and to read files from your Google Drive. These services are required for the plugin to work. No other external services are used.

Site visitors never connect to Google directly. Galleries, file lists, image thumbnails and downloads are requested by your WordPress server and served through your site, so visitor data (such as IP addresses) is not sent to Google by this plugin.

**Google OAuth 2.0** (accounts.google.com, oauth2.googleapis.com)
Used to authenticate the site administrator's Google account. When you click "Connect Google Drive", your browser opens Google's consent page at accounts.google.com. After you approve access, Google sends an authorization code back to your site, and your server exchanges it at oauth2.googleapis.com for access and refresh tokens, which are stored in your WordPress database.
Data sent: OAuth Client ID, Client Secret, redirect URI, authorization code, and the refresh token (during token refresh).
Sent when: you connect or reconnect Google Drive, and when the access token expires and is refreshed.
Terms of Service: https://policies.google.com/terms
Privacy Policy: https://policies.google.com/privacy

**Google Drive API** (www.googleapis.com, googleusercontent.com)
Used to list folders and files, load image thumbnails, and download files from the Google Drive account you connected. Requests are made by your WordPress server. Thumbnails are loaded from the thumbnail address returned by the Drive API, which is hosted on googleusercontent.com.
Data sent: the OAuth access token (in the Authorization header) and the requested folder or file IDs.
Sent when: you browse folders in the admin, a page with a gallery or file browser is viewed, an image thumbnail is loaded, or a visitor downloads a file.
Terms of Service: https://developers.google.com/terms
Privacy Policy: https://policies.google.com/privacy

**Google User Info API** (www.googleapis.com)
Used to show the connected Google account's name, email address and profile picture on the VaultBit Connect page in the WordPress admin. Your server sends the request. The profile picture is then loaded by the administrator's browser from googleusercontent.com.
Data sent: the OAuth access token (in the Authorization header).
Sent when: an administrator opens the Connect page while Google Drive is connected.
Terms of Service: https://developers.google.com/terms
Privacy Policy: https://policies.google.com/privacy

VaultBit's use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements: https://developers.google.com/terms/api-services-user-data-policy

== Source Code ==

The human-readable source code and build configuration are maintained in the public repository:

https://github.com/wpchillers/vaultbit

**Building from source:**

The plugin package includes the compiled JavaScript and CSS for the admin app and the Gutenberg blocks. To rebuild these assets, run `npm ci` and then `npm run build` from the plugin root directory.

The admin app and the blocks use `@wordpress/scripts` (webpack). For development with live rebuilds, run `npm run start:admin` (admin app), `npm run start` (Gallery block) or `npm run start:browser` (File Browser block).

== Installation ==

1. Upload the plugin folder to the `/wp-content/plugins/` directory, or install the plugin from the WordPress plugin directory.
2. Activate the plugin through the **Plugins** menu in WordPress.
3. Go to **VaultBit** in the WordPress admin menu.
4. Follow the Connect page instructions to set up your Google Cloud credentials.
5. Click **Connect Google Drive** to authorize with your Google account.
6. Choose your display mode (Block or Shortcode).
7. Add the VaultBit Gallery or File Browser block to any page, or use the shortcodes.

== Frequently Asked Questions ==

= Is my Google account data safe? =

Yes. VaultBit uses your own Google Cloud credentials. Your Client ID, Client Secret and tokens are stored only in your WordPress database and are sent only to Google. VaultBit requests read-only access to your Drive. It never edits or deletes your files and never changes their sharing settings in Google Drive. Keep in mind that files inside the Gallery and File Browser folders you select are public on your site: visitors can view and download them.

= Do I need a Google Cloud account? =

Yes, you need a free Google Cloud account to create your OAuth credentials. Our step-by-step setup guide walks you through the process in about 10 minutes.

= Do my site visitors need a Google account? =

No. Only the site administrator connects a Google account. Visitors can view galleries and browse files without signing in to Google.

= Can visitors see other files in my Google Drive? =

No. Visitors can only reach the Gallery folder and the File Browser folder you selected (and its subfolders). Every image and download link is signed by your site and only works for that file and folder.

= What display modes are available? =

VaultBit supports two display modes: Block mode (Gutenberg blocks) and Shortcode mode. You can choose your preferred mode on the Connect page.

= What are the available shortcodes? =

* Gallery: `[vaultbit_gallery folder_id="YOUR_FOLDER_ID"]`
* File Browser: `[vaultbit_browser folder_id="YOUR_FOLDER_ID"]`

= Does VaultBit store my Drive files on my server? =

No. Files are read from Google Drive in real time and served through a secure proxy. Nothing is stored on your server.

= Which external services does VaultBit use? =

Only Google services. See the **External services** section above for details, including the terms of service and privacy policy links.

== Screenshots ==

1. Connect page: set up your Google Cloud credentials and connect your Google Drive
2. Folder browser: browse your Drive folders in grid or list view
3. Gallery block: display images from Google Drive
4. File browser: browse and download files from Google Drive
5. Frontend gallery: image gallery on your WordPress site

== Changelog ==

= 1.1.1 =
* Changed: Plugin renamed to VaultBit for Google Drive, with text domain `vaultbit-for-google-drive`
* Security: Public image, folder and download endpoints now require a signed access link bound to the file, the selected folder and the request type
* Security: Public endpoints only allow files inside the folders selected in the plugin settings
* Security: Added the X-Content-Type-Options nosniff header to proxied images and downloads
* Fixed: Gallery image links keep working on sites that use page caching
* Fixed: OAuth popup callback now uses wp_enqueue_script instead of an inline script
* Fixed: Shortcode warning messages are now properly escaped
* Added: External services documentation with Google terms of service and privacy policy links
* Added: Source code section and build instructions

= 1.1.0 =
* Changed: Users now provide their own Google Cloud credentials
* Changed: OAuth flow connects directly to Google
* Added: Popup OAuth flow for a smoother connection experience
* Added: Disconnect Only and Full Reset options
* Added: Deactivate modal on the Plugins page with cleanup options
* Fixed: Token refresh now works directly through the Google API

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
Security update: signed access links for public images and downloads, and WordPress.org compliance fixes. Recommended for all users.

= 1.1.0 =
Architecture update: you will need to set up your own Google Cloud credentials after updating. See the Connect page for instructions.

= 1.0.0 =
Initial release of VaultBit.