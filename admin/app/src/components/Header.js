import { __ } from '@wordpress/i18n';

/**
 * VaultBit Admin Header Component
 *
 * Displays the plugin name, version, and navigation tabs.
 * Gallery and File Browser tabs only shown in shortcode mode.
 */
const Header = ({ activePage, onNavigate, displayMode }) => {
	const tabs = [
		{ id: 'connect', label: __('Connect', 'vaultbit-for-google-drive') },
		// Only show these tabs in shortcode mode
		...(displayMode === 'shortcode' ? [
			{ id: 'gallery', label: __('Gallery', 'vaultbit-for-google-drive') },
			{ id: 'browser', label: __('File Browser', 'vaultbit-for-google-drive') },
		] : []),
	];

	return (
		<div className="vaultbit-admin__header vb-bg-white vb-border-b vb-border-gray-200 vb-mb-6">
			<div className="vaultbit-admin__header-inner vb-max-w-4xl vb-mx-auto vb-px-6">
				<div className="vaultbit-admin__brand">
				<img
					className="vaultbit-admin__brand-icon"
					src={`${vaultbitAdminData.pluginUrl}assets/vaultbit-icon-transparent.svg`}
					alt=""
					aria-hidden="true"
				/>
					<div>
						<div className="vaultbit-admin__brand-title">
							<h1 className="vb-text-xl vb-font-semibold vb-text-gray-800 vb-m-0">
								{__('VaultBit for Google Drive', 'vaultbit-for-google-drive')}
							</h1>
							<span className="vb-text-xs vb-text-gray-400 vb-bg-gray-100 vb-px-2 vb-py-1 vb-rounded">
								v{vaultbitAdminData.version}
							</span>
						</div>
						<p className="vaultbit-admin__brand-description">
							{__('Google Drive integration settings', 'vaultbit-for-google-drive')}
						</p>
					</div>
				</div>

				{ /* Navigation tabs */}
				<div className="vaultbit-admin__tabs vb-flex vb-gap-1">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => onNavigate(tab.id)}
							className={`vaultbit-admin__tab vb-px-4 vb-py-3 vb-text-sm vb-border-0 vb-bg-transparent vb-cursor-pointer ${activePage === tab.id ? 'is-active' : ''}`}
						>
							{tab.label}
						</button>
					))}
				</div>
			</div>
		</div>
	);
};

export default Header;
