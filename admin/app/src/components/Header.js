/**
 * Drivo Admin Header Component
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
		<div className="drv-bg-white drv-border-b drv-border-gray-200 drv-mb-6">
			<div className="drv-max-w-4xl drv-mx-auto drv-px-6">
				<div className="drv-flex drv-items-center drv-gap-3 drv-py-4 drv-border-b drv-border-gray-100">
					<h1 className="drv-text-xl drv-font-semibold drv-text-gray-800 drv-m-0">
						Drivo
					</h1>
					<span className="drv-text-xs drv-text-gray-400 drv-bg-gray-100 drv-px-2 drv-py-1 drv-rounded">
						v{drivoAdminData.version}
					</span>
				</div>

				{ /* Navigation tabs */}
				<div className="drv-flex drv-gap-1">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => onNavigate(tab.id)}
							className={`drv-px-4 drv-py-3 drv-text-sm drv-border-0 drv-bg-transparent drv-cursor-pointer drv-border-b-2 ${activePage === tab.id ? 'drv-border-blue-600 drv-text-blue-600 drv-font-medium' : 'drv-border-transparent drv-text-gray-500 hover:drv-text-gray-700'}`}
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
