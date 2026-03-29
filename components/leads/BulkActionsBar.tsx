"use client";

import { Chip } from "@heroui/react";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { PitchButton } from "@/components/ui/button";

interface BulkActionsBarProps {
  selectedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onDelete: () => void;
  onCreatePitches: () => void;
  isDeleting?: boolean;
  isCreating?: boolean;
  hasWebsites?: boolean;
}

export function BulkActionsBar({
  selectedCount,
  totalCount,
  onSelectAll,
  onDeselectAll,
  onDelete,
  onCreatePitches,
  isDeleting = false,
  isCreating = false,
  hasWebsites = true,
}: BulkActionsBarProps) {
  const allSelected = selectedCount === totalCount && totalCount > 0;

  return (
    <div className="pitch_glass-panel flex flex-col gap-3 rounded-[24px] p-4 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <PitchButton radius="full" variant="light" onPress={allSelected ? onDeselectAll : onSelectAll}>
          {allSelected ? "deselect all" : "select all"}
        </PitchButton>
        <Chip variant="flat">
          {selectedCount > 0
            ? `${selectedCount} of ${totalCount} selected`
            : `${totalCount} lead${totalCount === 1 ? "" : "s"}`}
        </Chip>
      </div>

      {selectedCount > 0 ? (
        <div className="flex flex-wrap gap-2">
          {hasWebsites ? (
            <PitchButton
              color="secondary"
              radius="full"
              variant="flat"
              onPress={onCreatePitches}
              startContent={isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            >
              create pitch{selectedCount === 1 ? "" : "es"}
            </PitchButton>
          ) : null}
          <PitchButton
            color="danger"
            radius="full"
            variant="flat"
            onPress={onDelete}
            startContent={isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          >
            delete
          </PitchButton>
        </div>
      ) : null}
    </div>
  );
}
