const FILE_TYPES = [
	{
		extensions: ['pdf'],
		mimeTypes: ['application/pdf'],
		label: 'PDF',
		color: '#dc2626',
		background: '#fef2f2',
	},
	{
		extensions: ['doc', 'docx', 'odt', 'rtf'],
		mimeTypes: ['document', 'wordprocessingml', 'msword', 'opendocument.text'],
		label: 'DOC',
		color: '#2563eb',
		background: '#eff6ff',
	},
	{
		extensions: ['xls', 'xlsx', 'ods', 'csv'],
		mimeTypes: ['spreadsheet', 'excel', 'opendocument.spreadsheet', 'csv'],
		label: 'XLS',
		color: '#15803d',
		background: '#f0fdf4',
	},
	{
		extensions: ['ppt', 'pptx', 'odp'],
		mimeTypes: ['presentation', 'powerpoint', 'opendocument.presentation'],
		label: 'PPT',
		color: '#c2410c',
		background: '#fff7ed',
	},
	{
		extensions: ['zip', 'rar', '7z', 'tar', 'gz'],
		mimeTypes: ['zip', 'compressed', 'archive'],
		label: 'ZIP',
		color: '#7c3aed',
		background: '#f5f3ff',
	},
	{
		extensions: ['txt', 'md', 'log'],
		mimeTypes: ['text/plain', 'markdown'],
		label: 'TXT',
		color: '#475569',
		background: '#f1f5f9',
	},
];

function getFileType(mimeType = '', name = '') {
	const mime = (mimeType || '').toLowerCase();
	const extension = (name || '').split('.').pop().toLowerCase();
	const matchingType = FILE_TYPES.find((type) => (
		type.extensions.includes(extension)
		|| type.mimeTypes.some((value) => mime.includes(value))
	));

	if (matchingType) {
		return matchingType;
	}

	if (mime.startsWith('image/') || ['svg', 'webp', 'png', 'jpg', 'jpeg', 'gif'].includes(extension)) {
		return { label: 'IMG', color: '#0891b2', background: '#ecfeff' };
	}
	if (mime.startsWith('video/')) {
		return { label: 'VIDEO', color: '#7c3aed', background: '#f5f3ff' };
	}
	if (mime.startsWith('audio/')) {
		return { label: 'AUDIO', color: '#d97706', background: '#fffbeb' };
	}

	return { label: 'FILE', color: '#64748b', background: '#f1f5f9' };
}

export default function DriveFileIcon({ mimeType, name, size = 36 }) {
	const type = getFileType(mimeType, name);

	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={size}
			height={size}
			viewBox="0 0 48 56"
			role="img"
			aria-label={`${type.label} file`}
			style={{ display: 'block', flexShrink: 0 }}
		>
			<rect x="1" y="1" width="46" height="54" rx="9" fill={type.background} />
			<path
				d="M14 6h13l9 9v20a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4Z"
				fill="#fff"
				stroke={type.color}
				strokeWidth="2"
				strokeLinejoin="round"
			/>
			<path d="M27 6v9h9" fill={type.background} stroke={type.color} strokeWidth="2" strokeLinejoin="round" />
			<path d="M16 21h12M16 26h12M16 31h7" stroke={type.color} strokeWidth="1.8" strokeLinecap="round" opacity=".55" />
			<rect x="7" y="40" width="34" height="11" rx="3.5" fill={type.color} />
			<text x="24" y="47.7" fill="#fff" fontFamily="Arial, sans-serif" fontSize="6.5" fontWeight="700" textAnchor="middle">
				{type.label}
			</text>
		</svg>
	);
}
