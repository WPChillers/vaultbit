/**
 * VaultBit File Browser
 *
 * Handles folder navigation, list/grid view toggle,
 * file search, and file preview modal.
 */
(function () {
	var __ = window.wp.i18n.__;

	/**
	 * Initialize all browser instances on the page.
	 */
	function initBrowsers() {
		var browsers = document.querySelectorAll('.vaultbit-browser');
		browsers.forEach(function (browser) {
			initBrowser(browser);
		});
	}

	/**
	 * Initialize a single browser instance.
	 *
	 * @param {HTMLElement} browser The browser container element.
	 */
	function initBrowser(browser) {
		var folderId = browser.getAttribute('data-folder-id');
		var rootId = browser.getAttribute('data-root-folder-id') || folderId;
		var folderName = browser.getAttribute('data-folder-name') || __('Home', 'vaultbit-for-google-drive');
		var restUrl = browser.getAttribute('data-rest-url');
		var nonce = browser.getAttribute('data-nonce');

		// Navigation history stack — [ { id, name }, ... ]
		var history = [{ id: folderId, name: folderName }];
		var latestFolderRequest = 0;

		// View toggle elements
		var viewBtns = browser.querySelectorAll('.vaultbit-browser__view-btn');
		var listView = browser.querySelector('.vaultbit-browser__list');
		var gridView = browser.querySelector('.vaultbit-browser__grid');
		var searchEl = browser.querySelector('.vaultbit-browser__search');

		// Current active view
		var activeView = 'list';

		/**
		 * Fetch contents of a folder from REST API.
		 *
		 * @param {string} id Folder ID to fetch.
		 */
		function fetchFolder(id, access) {
			var requestId = ++latestFolderRequest;
			showLoading();

			var accessParam = access ? '&access=' + encodeURIComponent(access) : '';
			fetch(restUrl + 'drive/contents?folder_id=' + encodeURIComponent(id) + '&root_id=' + encodeURIComponent(rootId) + accessParam, {
				cache: 'no-store',
				headers: {
					'X-WP-Nonce': nonce,
				},
			})
				.then(function (res) {
					if (requestId !== latestFolderRequest) {
						return null;
					}
					if (!res.ok) {
						throw new Error(__('Failed to load files. Please try again.', 'vaultbit-for-google-drive'));
					}
					return res.json();
				})
				.then(function (data) {
					if (!data || requestId !== latestFolderRequest) {
						return;
					}
					renderContents(data.folders || [], data.files || []);
					renderBreadcrumb();
				})
				.catch(function (err) {
					if (requestId !== latestFolderRequest) {
						return;
					}
					console.error('VaultBit: Failed to fetch folder contents', err);
					showError();
				});
		}

		/**
		 * Render folders and files into list and grid views.
		 *
		 * @param {Array} folders
		 * @param {Array} files
		 */
		function renderContents(folders, files) {
			// Clear existing content (keep header)
			var listHeader = listView.querySelector('.vaultbit-browser__list-header');
			listView.innerHTML = '';
			if (listHeader) {
				listView.appendChild(listHeader);
			}
			gridView.innerHTML = '';

			// Render folders first
			folders.forEach(function (folder) {
				listView.appendChild(createListRow(folder, true));
				gridView.appendChild(createGridItem(folder, true));
			});

			// Render files
			files.forEach(function (file) {
				listView.appendChild(createListRow(file, false));
				gridView.appendChild(createGridItem(file, false));
			});

			// Show empty state
			if (folders.length === 0 && files.length === 0) {
				var empty = document.createElement('div');
				empty.className = 'vaultbit-browser__empty';
				empty.textContent = __('This folder is empty.', 'vaultbit-for-google-drive');
				listView.appendChild(empty);
				gridView.appendChild(empty.cloneNode(true));
			}
		}

		/**
		 * Create a list row for a file or folder.
		 *
		 * @param {Object}  item     File or folder object.
		 * @param {boolean} isFolder Whether the item is a folder.
		 * @return {HTMLElement}
		 */
		function createListRow(item, isFolder) {
			var row = document.createElement('div');
			row.className = 'vaultbit-browser__list-row';
			row.setAttribute('data-name', (item.name || '').toLowerCase());

			var icon = getFileIcon(item, isFolder, rootId);
			var size = item.size ? formatSize(item.size) : '—';
			var type = isFolder ? __('Folder', 'vaultbit-for-google-drive') : getFileTypeLabel(item.mimeType);
			var actions = isFolder ? '' : getFileActions(item);

			row.innerHTML =
				'<span class="vaultbit-browser__file-name">' + icon + escHtml(item.name) + '</span>' +
				'<span class="vaultbit-browser__file-type">' + type + '</span>' +
				'<span class="vaultbit-browser__file-size">' + size + '</span>' +
				'<span class="vaultbit-browser__file-actions">' + actions + '</span>';

			// Folder click — navigate inside
			if (isFolder) {
				row.querySelector('.vaultbit-browser__file-name').style.cursor = 'pointer';
				row.querySelector('.vaultbit-browser__file-name').addEventListener('click', function () {
					navigateTo(item.id, item.name, item.vaultbit_access);
				});
			}

			return row;
		}

		/**
		 * Create a grid item for a file or folder.
		 *
		 * @param {Object}  item
		 * @param {boolean} isFolder
		 * @return {HTMLElement}
		 */
		function createGridItem(item, isFolder) {
			var el = document.createElement('div');
			el.className = 'vaultbit-browser__grid-item';
			el.setAttribute('data-name', (item.name || '').toLowerCase());

			var icon = getFileIcon(item, isFolder, rootId);
			var actions = isFolder ? '' : getFileActions(item);

			el.innerHTML =
				'<div class="vaultbit-browser__grid-icon">' + icon + '</div>' +
				'<div class="vaultbit-browser__grid-name">' + escHtml(item.name) + '</div>' +
				'<div class="vaultbit-browser__grid-actions">' + actions + '</div>';

			// Folder click — navigate inside
			if (isFolder) {
				el.style.cursor = 'pointer';
				el.addEventListener('click', function (e) {
					if (!e.target.closest('.vaultbit-browser__btn')) {
						navigateTo(item.id, item.name, item.vaultbit_access);
					}
				});
			}

			return el;
		}

		/**
		 * Get action buttons HTML for a file.
		 *
		 * @param {Object} file
		 * @return {string}
		 */
		function getFileActions(file) {
			var actions = '';
			var viewUrl = file.webViewLink || '';
			var restUrl = window.vaultbitData ? window.vaultbitData.restUrl : '';
			var dlUrl = file.id && file.vaultbit_download_access
				? restUrl + 'drive/download?id=' + encodeURIComponent(file.id) + '&name=' + encodeURIComponent(file.name) + '&root_id=' + encodeURIComponent(rootId) + '&access=' + encodeURIComponent(file.vaultbit_download_access)
				: '';

			if (viewUrl) {
				actions += '<a href="' + viewUrl + '" target="_blank" rel="noopener" class="vaultbit-browser__btn vaultbit-browser__btn--view" title="' + __('Open', 'vaultbit-for-google-drive') + '">' +
					'<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>' +
					'</a>';
			}

			if (dlUrl) {
				actions += '<a href="' + dlUrl + '" class="vaultbit-browser__btn vaultbit-browser__btn--download" title="' + __('Download', 'vaultbit-for-google-drive') + '">' +
					'<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
					'</a>';
			}

			return actions;
		}

		/**
		 * Navigate into a folder.
		 *
		 * @param {string} id   Folder ID.
		 * @param {string} name Folder name.
		 * @param {string} access Signed access token for this folder.
		 */
		function navigateTo(id, name, access) {
			history.push({ id: id, name: name, access: access });
			fetchFolder(id, access);
		}

		/**
		 * Render breadcrumb navigation.
		 */
		function renderBreadcrumb() {
			var breadcrumb = browser.querySelector('.vaultbit-browser__breadcrumb');
			breadcrumb.innerHTML = '';

			history.forEach(function (item, index) {
				var isLast = index === history.length - 1;

				var crumb = document.createElement('span');
				crumb.className = 'vaultbit-browser__crumb' + (isLast ? ' vaultbit-browser__crumb--active' : '');
				crumb.textContent = item.name;

				if (!isLast) {
					crumb.style.cursor = 'pointer';
					crumb.addEventListener('click', function () {
						// Navigate back to this level
						history = history.slice(0, index + 1);
						fetchFolder(item.id, item.access);
					});
				}

				breadcrumb.appendChild(crumb);

				// Add separator
				if (!isLast) {
					var sep = document.createElement('span');
					sep.className = 'vaultbit-browser__crumb-sep';
					sep.textContent = '›';
					breadcrumb.appendChild(sep);
				}
			});
		}

		/**
		 * Show loading state.
		 */
		function showLoading() {
			var listHeader = listView.querySelector('.vaultbit-browser__list-header');
			listView.innerHTML = '<div class="vaultbit-browser__loading">' + __('Loading...', 'vaultbit-for-google-drive') + '</div>';
			if (listHeader) {
				listView.insertBefore(listHeader, listView.firstChild);
			}
			gridView.innerHTML = '<div class="vaultbit-browser__loading">' + __('Loading...', 'vaultbit-for-google-drive') + '</div>';
		}

		/**
		 * Show error state.
		 */
		function showError() {
			listView.innerHTML = '<div class="vaultbit-browser__empty">' + __('Failed to load files. Please try again.', 'vaultbit-for-google-drive') + '</div>';
			gridView.innerHTML = '';
		}

		// View toggle
		viewBtns.forEach(function (btn) {
			btn.addEventListener('click', function () {
				var view = btn.getAttribute('data-view');
				activeView = view;

				viewBtns.forEach(function (b) {
					b.classList.remove('vaultbit-browser__view-btn--active');
				});
				btn.classList.add('vaultbit-browser__view-btn--active');
				// Save selected view to localStorage
				localStorage.setItem('vaultbit_browser_view', view);

				if (view === 'list') {
					listView.classList.add('vaultbit-browser__view--active');
					gridView.classList.remove('vaultbit-browser__view--active');
				} else {
					gridView.classList.add('vaultbit-browser__view--active');
					listView.classList.remove('vaultbit-browser__view--active');
				}
			});
		});

		// Search / filter
		if (searchEl) {
			searchEl.addEventListener('input', function () {
				var query = searchEl.value.toLowerCase().trim();
				var items = browser.querySelectorAll('[data-name]');

				items.forEach(function (item) {
					var name = item.getAttribute('data-name');
					if (name.indexOf(query) !== -1) {
						item.classList.remove('vaultbit-hidden');
					} else {
						item.classList.add('vaultbit-hidden');
					}
				});
			});
		}

		// Restore saved view from localStorage
		var savedView = localStorage.getItem('vaultbit_browser_view');
		if (savedView) {
			var savedBtn = browser.querySelector('.vaultbit-browser__view-btn[data-view="' + savedView + '"]');
			if (savedBtn) {
				savedBtn.click();
			}
		}

		// Initial load
		fetchFolder(folderId);
		renderBreadcrumb();
	}

	/**
	 * Get file icon or thumbnail SVG.
	 *
	 * Shows image thumbnails and type badges for files without image previews.
	 *
	 * @param {Object}  item     File or folder object (id, mimeType, thumbnailLink).
	 * @param {boolean} isFolder
	 * @param {string}  rootId
	 * @return {string}
	 */
	function getFileIcon(item, isFolder, rootId) {
		var mime = item.mimeType;
		var fileId = item.id;

		if (isFolder) {
			return '<svg class="vaultbit-file-icon" xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" aria-hidden="true"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" stroke="none"/><rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" stroke="none"/></svg>';
		}

		// The proxy only serves image files.
		if (!isFolder && item.thumbnailLink && fileId && rootId && item.vaultbit_image_access && mime && mime.indexOf('image/') === 0) {
			var restBase = window.vaultbitData ? window.vaultbitData.restUrl : '';
			var thumbUrl = restBase + 'drive/image?id=' + encodeURIComponent(fileId) + '&size=200&root_id=' + encodeURIComponent(rootId) + '&access=' + encodeURIComponent(item.vaultbit_image_access);
			return '<img src="' + thumbUrl + '" alt="" class="vaultbit-file-thumb" loading="lazy" />';
		}

		var type = getFileTypeInfo(mime, item.name);
		return '<svg class="vaultbit-file-icon vaultbit-file-icon--type" xmlns="http://www.w3.org/2000/svg" width="36" height="42" viewBox="0 0 48 56" aria-hidden="true">' +
			'<rect x="1" y="1" width="46" height="54" rx="9" fill="' + type.background + '"/>' +
			'<path d="M14 6h13l9 9v20a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4Z" fill="#fff" stroke="' + type.color + '" stroke-width="2" stroke-linejoin="round"/>' +
			'<path d="M27 6v9h9" fill="' + type.background + '" stroke="' + type.color + '" stroke-width="2" stroke-linejoin="round"/>' +
			'<path d="M16 21h12M16 26h12M16 31h7" stroke="' + type.color + '" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>' +
			'<rect x="7" y="40" width="34" height="11" rx="3.5" fill="' + type.color + '"/>' +
			'<text x="24" y="47.7" fill="#fff" font-family="Arial,sans-serif" font-size="6.5" font-weight="700" text-anchor="middle">' + type.label + '</text>' +
			'</svg>';
	}

	function getFileTypeInfo(mime, name) {
		mime = (mime || '').toLowerCase();
		var extension = ((name || '').split('.').pop() || '').toLowerCase();
		var types = [
			{ extensions: ['pdf'], mimeTypes: ['application/pdf'], label: 'PDF', color: '#dc2626', background: '#fef2f2' },
			{ extensions: ['doc', 'docx', 'odt', 'rtf'], mimeTypes: ['document', 'wordprocessingml', 'msword', 'opendocument.text'], label: 'DOC', color: '#2563eb', background: '#eff6ff' },
			{ extensions: ['xls', 'xlsx', 'ods', 'csv'], mimeTypes: ['spreadsheet', 'excel', 'opendocument.spreadsheet', 'csv'], label: 'XLS', color: '#15803d', background: '#f0fdf4' },
			{ extensions: ['ppt', 'pptx', 'odp'], mimeTypes: ['presentation', 'powerpoint', 'opendocument.presentation'], label: 'PPT', color: '#c2410c', background: '#fff7ed' },
			{ extensions: ['zip', 'rar', '7z', 'tar', 'gz'], mimeTypes: ['zip', 'compressed', 'archive'], label: 'ZIP', color: '#7c3aed', background: '#f5f3ff' },
			{ extensions: ['txt', 'md', 'log'], mimeTypes: ['text/plain', 'markdown'], label: 'TXT', color: '#475569', background: '#f1f5f9' },
		];

		for (var i = 0; i < types.length; i++) {
			if (types[i].extensions.indexOf(extension) !== -1
				|| types[i].mimeTypes.some(function (value) { return mime.indexOf(value) !== -1; })) {
				return types[i];
			}
		}

		if (mime.indexOf('image/') === 0 || ['svg', 'webp', 'png', 'jpg', 'jpeg', 'gif'].indexOf(extension) !== -1) {
			return { label: 'IMG', color: '#0891b2', background: '#ecfeff' };
		}
		if (mime.indexOf('video/') === 0) {
			return { label: 'VIDEO', color: '#7c3aed', background: '#f5f3ff' };
		}
		if (mime.indexOf('audio/') === 0) {
			return { label: 'AUDIO', color: '#d97706', background: '#fffbeb' };
		}

		return { label: 'FILE', color: '#64748b', background: '#f1f5f9' };
	}


	/**
	 * Get human readable file type label.
	 *
	 * @param {string} mime
	 * @return {string}
	 */
	function getFileTypeLabel(mime) {
		if (!mime) { return __('File', 'vaultbit-for-google-drive'); }
		if (mime === 'application/pdf') { return __('PDF', 'vaultbit-for-google-drive'); }
		if (mime.indexOf('image/') === 0) { return __('Image', 'vaultbit-for-google-drive'); }
		if (mime.indexOf('video/') === 0) { return __('Video', 'vaultbit-for-google-drive'); }
		if (mime.indexOf('audio/') === 0) { return __('Audio', 'vaultbit-for-google-drive'); }
		if (mime.indexOf('spreadsheet') !== -1) { return __('Spreadsheet', 'vaultbit-for-google-drive'); }
		if (mime.indexOf('document') !== -1) { return __('Document', 'vaultbit-for-google-drive'); }
		if (mime.indexOf('presentation') !== -1) { return __('Presentation', 'vaultbit-for-google-drive'); }
		return __('File', 'vaultbit-for-google-drive');
	}

	/**
	 * Format file size in human readable format.
	 *
	 * @param {number} bytes
	 * @return {string}
	 */
	function formatSize(bytes) {
		if (bytes >= 1073741824) { return (bytes / 1073741824).toFixed(2) + ' GB'; }
		if (bytes >= 1048576) { return (bytes / 1048576).toFixed(2) + ' MB'; }
		if (bytes >= 1024) { return (bytes / 1024).toFixed(2) + ' KB'; }
		return bytes + ' B';
	}

	/**
	 * Escape HTML special characters.
	 *
	 * @param {string} str
	 * @return {string}
	 */
	function escHtml(str) {
		return String(str)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	// Initialize on DOM ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initBrowsers);
	} else {
		initBrowsers();
	}

})();
