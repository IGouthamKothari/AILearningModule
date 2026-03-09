# Custom Confirmation Dialog - Usage Guide

## Overview
We've replaced browser's ugly `confirm()` popups with a beautiful, reusable confirmation dialog system.

## How to Use

### 1. Import the hook
```tsx
import { useConfirm } from '@/components/ConfirmDialog';
```

### 2. Use in your component
```tsx
'use client';

export default function MyComponent() {
    const confirm = useConfirm();

    const handleDelete = async () => {
        const confirmed = await confirm({
            title: 'Delete Item?',
            message: 'This action cannot be undone.',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            variant: 'danger' // 'danger' | 'warning' | 'info'
        });

        if (confirmed) {
            // User clicked "Delete"
            await deleteItem();
        }
    };

    return <button onClick={handleDelete}>Delete</button>;
}
```

## Variants

- **danger** (red): For destructive actions like delete
- **warning** (yellow): For important warnings
- **info** (blue): For general confirmations

## Examples

### Delete Confirmation
```tsx
const confirmed = await confirm({
    title: 'Delete Module?',
    message: 'All student progress will be lost.',
    confirmText: 'Delete',
    variant: 'danger'
});
```

### Logout Confirmation
```tsx
const confirmed = await confirm({
    title: 'Logout?',
    message: 'You will need to login again.',
    confirmText: 'Logout',
    variant: 'warning'
});
```

### Submit Confirmation
```tsx
const confirmed = await confirm({
    title: 'Submit Assignment?',
    message: 'Make sure you have reviewed your work.',
    confirmText: 'Submit',
    variant: 'info'
});
```

## Where It's Used

- ✅ Delete Module (Dashboard)
- 🔜 Logout
- 🔜 Request Review
- 🔜 Reset Progress

Add more confirmations wherever needed!
