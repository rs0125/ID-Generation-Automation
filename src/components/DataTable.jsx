import React, { useState } from 'react';

function DataTable({ data }) {
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [generatingCards, setGeneratingCards] = useState(false);
    const [generateMessage, setGenerateMessage] = useState(null); // { type: 'success' | 'error', text: string }

    const toggleSelection = (id) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const toggleAll = () => {
        if (selectedIds.size === data.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(data.map(item => item.id)));
        }
    };

    const handleGenerateIdCards = async () => {
        try {
            setGeneratingCards(true);
            setGenerateMessage(null);

            const rowIdsArray = Array.from(selectedIds);
            console.log('🎫 Generating ID cards for:', rowIdsArray);

            const result = await window.api.generateIdCards(rowIdsArray);

            if (result.cancelled) {
                setGenerateMessage({ type: 'info', text: 'Save cancelled' });
                return;
            }

            if (result.success) {
                const message = result.errors && result.errors.length > 0
                    ? `✅ Generated ${result.successCount}/${result.totalCount} ID cards. ${result.errors.length} failed. Saved to: ${result.filePath}`
                    : `✅ Successfully generated ${result.successCount} ID card${result.successCount > 1 ? 's' : ''}! Saved to: ${result.filePath}`;

                setGenerateMessage({ type: 'success', text: message });

                // Clear selection after successful generation
                setTimeout(() => {
                    setSelectedIds(new Set());
                    setGenerateMessage(null);
                }, 5000);
            } else {
                setGenerateMessage({ type: 'error', text: result.error || 'Failed to generate ID cards' });
            }

        } catch (error) {
            console.error('Error generating ID cards:', error);
            setGenerateMessage({ type: 'error', text: 'Failed to generate ID cards: ' + error.message });
        } finally {
            setGeneratingCards(false);
        }
    };


    return (
        <div style={{ overflowX: 'auto' }}>
            <table>
                <thead>
                    <tr>
                        <th>
                            <input
                                type="checkbox"
                                checked={data.length > 0 && selectedIds.size === data.length}
                                onChange={toggleAll}
                            />
                        </th>
                        <th>Avatar</th>
                        <th>Name</th>
                        <th>Father/Husband</th>
                        <th>Blood Group</th>
                        <th>Mobile</th>
                        <th>Address</th>
                        <th>Registration ID</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((item) => (
                        <tr
                            key={item.id}
                            className={selectedIds.has(item.id) ? 'selected' : ''}
                        >
                            <td>
                                <input
                                    type="checkbox"
                                    checked={selectedIds.has(item.id)}
                                    onChange={() => toggleSelection(item.id)}
                                />
                            </td>
                            <td>
                                <div className="avatar">
                                    {item.imageBase64 ? (
                                        <img
                                            src={item.imageBase64}
                                            alt={item.name}
                                        />
                                    ) : (
                                        <svg
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                            />
                                        </svg>
                                    )}
                                </div>
                            </td>
                            <td>
                                <div className="name-cell">
                                    <strong>{item.name}</strong>
                                    {!item.imageBase64 && item.imageUrl && (
                                        <div className="image-warning">
                                            ⚠️ Image missing
                                        </div>
                                    )}
                                </div>
                            </td>
                            <td>{item.fatherName || '-'}</td>
                            <td>
                                <span style={{
                                    display: 'inline-block',
                                    padding: '0.25rem 0.5rem',
                                    background: item.bloodGroup ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                                    color: item.bloodGroup ? '#ef4444' : 'var(--text-muted)',
                                    borderRadius: '0.25rem',
                                    fontWeight: '600',
                                    fontSize: '0.875rem'
                                }}>
                                    {item.bloodGroup || '-'}
                                </span>
                            </td>
                            <td>{item.mobile || '-'}</td>
                            <td style={{ maxWidth: '250px', whiteSpace: 'normal', lineHeight: '1.4' }}>
                                {item.address || '-'}
                            </td>
                            <td>
                                <code style={{
                                    fontSize: '0.875rem',
                                    padding: '0.25rem 0.5rem',
                                    background: 'rgba(59, 130, 246, 0.1)',
                                    color: '#60a5fa',
                                    borderRadius: '0.25rem'
                                }}>
                                    {item.registrationId || '-'}
                                </code>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Selection Footer & Actions */}
            {selectedIds.size > 0 && (
                <div className="selection-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', flex: 1 }}>
                        <span>
                            {selectedIds.size} of {data.length} selected
                        </span>

                        <button
                            onClick={handleGenerateIdCards}
                            disabled={generatingCards}
                            className="btn btn-primary"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.625rem 1.25rem',
                                background: generatingCards ? 'var(--border)' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                cursor: generatingCards ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {generatingCards ? (
                                <>
                                    <div className="spinner" style={{
                                        width: '1rem',
                                        height: '1rem',
                                        borderWidth: '2px'
                                    }}></div>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <svg
                                        style={{ width: '1.25rem', height: '1.25rem' }}
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                        />
                                    </svg>
                                    Generate ID Cards ({selectedIds.size})
                                </>
                            )}
                        </button>
                    </div>

                    <button
                        onClick={() => {
                            setSelectedIds(new Set());
                            setGenerateMessage(null);
                        }}
                        disabled={generatingCards}
                    >
                        Clear selection
                    </button>
                </div>
            )}

            {/* Generation Message */}
            {generateMessage && (
                <div style={{
                    padding: '1rem 1.5rem',
                    background: generateMessage.type === 'success'
                        ? 'rgba(34, 197, 94, 0.1)'
                        : generateMessage.type === 'error'
                            ? 'rgba(239, 68, 68, 0.1)'
                            : 'rgba(59, 130, 246, 0.1)',
                    borderTop: '1px solid var(--border)',
                    color: generateMessage.type === 'success'
                        ? '#22c55e'
                        : generateMessage.type === 'error'
                            ? '#ef4444'
                            : '#3b82f6',
                    fontSize: '0.875rem',
                    wordBreak: 'break-all'
                }}>
                    {generateMessage.text}
                </div>
            )}
        </div>
    );
}

export default DataTable;
