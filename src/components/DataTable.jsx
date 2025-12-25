import React, { useState } from 'react';

function DataTable({ data }) {
    const [selectedIds, setSelectedIds] = useState(new Set());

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
                                                d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                                            />
                                        </svg>
                                    )}
                                </div>
                            </td>
                            <td>
                                <div className="name-cell">{item.name}</div>
                                {!item.imageBase64 && item.imageUrl && (
                                    <div className="image-warning">
                                        ⚠️ Failed to load image
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Selection Counter */}
            {selectedIds.size > 0 && (
                <div className="selection-footer">
                    <span>
                        {selectedIds.size} of {data.length} selected
                    </span>
                    <button onClick={() => setSelectedIds(new Set())}>
                        Clear selection
                    </button>
                </div>
            )}
        </div>
    );
}

export default DataTable;
