'use client';

import { useConfirm } from '@/components/ConfirmDialog';
import { deleteModule } from '@/app/actions/modules';
import { useRouter } from 'next/navigation';

export default function DeleteModuleButton({ moduleId, moduleName }: { moduleId: string; moduleName: string }) {
    const confirm = useConfirm();
    const router = useRouter();

    const handleDelete = async () => {
        const confirmed = await confirm({
            title: 'Delete Module?',
            message: `Are you sure you want to delete "${moduleName}"? This action cannot be undone. All student progress and chat history for this module will be permanently lost.`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            variant: 'danger'
        });

        if (confirmed) {
            await deleteModule(moduleId);
            router.refresh();
        }
    };

    return (
        <button
            onClick={handleDelete}
            type="button"
            className="text-red-400 hover:text-red-300 text-xs bg-red-900/10 hover:bg-red-900/30 px-3 py-1 rounded transition"
        >
            Delete
        </button>
    );
}
