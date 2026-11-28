/**
 * VaultBit Admin Header Component
 *
 * Displays the plugin name, version, and navigation tabs.
 * Gallery and File Browser tabs only shown in shortcode mode.
 */
const Header = ({ activePage, onNavigate, displayMode }) => {
	const tabs = [
		{ id: 'connect', label: 'Connect' },
		// Only show these tabs in shortcode mode
		...(displayMode === 'shortcode' ? [
			{ id: 'gallery', label: 'Gallery' },
			{ id: 'browser', label: 'File Browser' },
		] : []),
	];

	return (
		<div className="vaultbit-admin__header drv-bg-white drv-border-b drv-border-gray-200 drv-mb-6">
			<div className="vaultbit-admin__header-inner drv-max-w-4xl drv-mx-auto drv-px-6">
				<div className="vaultbit-admin__brand">
					<span className="vaultbit-admin__brand-mark" aria-hidden="true">VB</span>
					<div>
						<div className="vaultbit-admin__brand-title">
							<h1 className="drv-text-xl drv-font-semibold drv-text-gray-800 drv-m-0">
								VaultBit
							</h1>
							<span className="drv-text-xs drv-text-gray-400 drv-bg-gray-100 drv-px-2 drv-py-1 drv-rounded">
								v{vaultbitAdminData.version}
							</span>
						</div>
						<p className="vaultbit-admin__brand-description">
							Google Drive integration settings
						</p>
					</div>
				</div>

				{ /* Navigation tabs */}
				<div className="vaultbit-admin__tabs drv-flex drv-gap-1">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => onNavigate(tab.id)}
							className={`vaultbit-admin__tab drv-px-4 drv-py-3 drv-text-sm drv-border-0 drv-bg-transparent drv-cursor-pointer ${activePage === tab.id ? 'is-active' : ''}`}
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
