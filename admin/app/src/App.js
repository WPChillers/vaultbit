/**
 * VaultBit Admin App
 *
 * Main app component. Conditionally shows tabs based on display mode.
 * - block mode: only Connect tab visible
 * - shortcode mode: Connect, Gallery, File Browser tabs visible
 * - no mode set: only Connect tab visible (first time setup)
 */

import { useState } from '@wordpress/element';
import Header from './components/Header';
import Connect from './pages/Connect';
import Gallery from './pages/Gallery';
import FileBrowser from './pages/FileBrowser';

const App = () => {
	const [activePage, setActivePage] = useState('connect');
	const [displayMode, setDisplayMode] = useState(vaultbitAdminData.displayMode || '');

	return (
		<div className="vaultbit-admin drv-min-h-screen drv-bg-gray-50">
			<Header
				activePage={activePage}
				onNavigate={setActivePage}
				displayMode={displayMode}
			/>
			{activePage === 'connect' && (
				<Connect
					displayMode={displayMode}
					onDisplayModeChange={setDisplayMode}
				/>
			)}
			{activePage === 'gallery' && <Gallery />}
			{activePage === 'browser' && <FileBrowser />}
		</div>
	);
};

export default App;
