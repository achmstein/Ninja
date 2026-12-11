import { GripVertical, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { type CatalogItemDto, type ItemCustomization, type ItemCustomizationDto } from '@ninja/api/catalog'
import { Input } from '@ninja/ui/input'
import { Separator } from '@ninja/ui/separator'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { AiButton } from '@/components/ai-button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { NinjaMark } from '@/components/ninja-mark'
import { ChoiceGlyph, DraftCard, formatAdjustment } from './customization-draft'
import { DraftActions } from './draft-actions'
import { GroupEditor } from './group-editor'
import { RemovedChoices } from './removed-choices'
import { useCustomizationsSection } from './use-customizations-section'

export type CustomizationsSectionProps = {
  item: CatalogItemDto
}

/** Rebuilds the full replace-all-options body the update endpoint expects. */
export function bodyFromDto(itemId: number, group: ItemCustomizationDto, displayOrder: number): ItemCustomization {
  return {
    catalogItemId: itemId,
    name: { en: group.name?.en ?? '', ar: group.name?.ar ?? null },
    isRequired: group.isRequired ?? false,
    allowMultiple: group.allowMultiple ?? false,
    displayOrder,
    options: (group.options ?? [])
      .slice()
      .sort((a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0))
      .map((option, index) => ({
        name: { en: option.name?.en ?? '', ar: option.name?.ar ?? null },
        priceAdjustment: Number(option.priceAdjustment ?? 0),
        isDefault: option.isDefault ?? false,
        displayOrder: index,
      })),
  }
}

/**
 * The groups a customer picks from (size, roast, extras), listed with their
 * options; groups edit inline and reorder by dragging the grip.
 */
export function CustomizationsSection(props: CustomizationsSectionProps) {
  const {
    t,
    currency,
    localized,
    itemId,
    editing,
    setEditing,
    deletingGroup,
    setDeletingGroup,
    assist,
    drafts,
    setDrafts,
    note,
    setNote,
    addingDraft,
    editingDraft,
    dragArmedId,
    setDragArmedId,
    draggingId,
    setDraggingId,
    dropTargetId,
    setDropTargetId,
    groups,
    isLoading,
    sortedGroups,
    invalidate,
    deleteGroup,
    askAssistant,
    discardDraft,
    addDrafts,
    handleDrop,
  } = useCustomizationsSection(props)
  return (
    <>
      <div>
        {isLoading ? (
          <div className='flex justify-center py-6'>
            <Spinner className='text-muted-foreground size-5' />
          </div>
        ) : sortedGroups.length === 0 && editing !== 'new' && drafts.length === 0 ? (
          <EmptyState
            compact
            icon={SlidersHorizontal}
            title={t('noCustomizations')}
            description={t('addCustomizationsHint')}
          />
        ) : (
          <div className='flex flex-col'>
            {sortedGroups.map((group, index) => {
              const groupId = Number(group.id)
              const multiple = group.allowMultiple ?? false
              const options = (group.options ?? [])
                .slice()
                .sort((a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0))

              if (editing === groupId) {
                return (
                  <div key={groupId}>
                    {index > 0 && <Separator className='my-4' />}
                    <GroupEditor
                      itemId={itemId}
                      group={group}
                      existingCount={groups.length}
                      onDone={() => setEditing(null)}
                      onSaved={invalidate}
                    />
                  </div>
                )
              }

              return (
                <div
                  key={groupId}
                  className={cn('group/card', draggingId === groupId && 'opacity-40')}
                  draggable={dragArmedId === groupId}
                  onDragStart={() => setDraggingId(groupId)}
                  onDragEnd={() => {
                    setDraggingId(null)
                    setDropTargetId(null)
                    setDragArmedId(null)
                  }}
                  onDragOver={(e) => {
                    if (draggingId == null || draggingId === groupId) return
                    e.preventDefault()
                    setDropTargetId(groupId)
                  }}
                  onDragLeave={() => setDropTargetId((current) => (current === groupId ? null : current))}
                  onDrop={() => handleDrop(groupId)}
                >
                  {index > 0 && <Separator className='my-4' />}
                  <div
                    className={cn(
                      '-mx-1 rounded-md px-1 transition-colors',
                      dropTargetId === groupId && 'bg-primary/5'
                    )}
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='flex min-w-0 items-start gap-1.5'>
                        {/* Grip arms native drag for this group only */}
                        <button
                          type='button'
                          aria-label={t('reorder')}
                          className='text-muted-foreground/40 hover:text-muted-foreground mt-0.5 cursor-grab active:cursor-grabbing'
                          onMouseDown={() => setDragArmedId(groupId)}
                          onMouseUp={() => setDragArmedId(null)}
                        >
                          <GripVertical className='h-4 w-4' />
                        </button>
                        <div className='min-w-0'>
                          <h4 className='truncate text-sm font-medium'>{localized(group.name)}</h4>
                          <p className='text-muted-foreground text-xs'>
                            {group.isRequired ? t('required') : t('optional')}
                            {' · '}
                            {multiple ? t('multipleChoice') : t('singleChoice')}
                          </p>
                        </div>
                      </div>
                      <div className='flex shrink-0 gap-0.5 opacity-40 transition-opacity group-hover/card:opacity-100 focus-within:opacity-100'>
                        <Button
                          variant='ghost'
                          size='icon'
                          className='size-7'
                          aria-label={`${t('edit')} ${localized(group.name)}`}
                          onClick={() => setEditing(groupId)}
                        >
                          <Pencil className='h-3.5 w-3.5' />
                        </Button>
                        <Button
                          variant='ghost'
                          size='icon'
                          className='hover:text-destructive size-7'
                          aria-label={`${t('delete')} ${localized(group.name)}`}
                          onClick={() => setDeletingGroup(group)}
                        >
                          <Trash2 className='h-3.5 w-3.5' />
                        </Button>
                      </div>
                    </div>

                    <div className='mt-2.5 flex flex-col gap-2 ps-[22px]'>
                      {options.map((option) => (
                        <div key={String(option.id)} className='flex items-center gap-2.5 text-sm'>
                          <ChoiceGlyph multiple={multiple} selected={option.isDefault ?? false} />
                          <span className='min-w-0 flex-1 truncate'>{localized(option.name)}</span>
                          {option.isOutOfStock && (
                            // Set by Inventory for the active branch;
                            // read-only here — it clears when the
                            // ingredient is back
                            <Badge variant='outline' className='text-destructive border-destructive/40 shrink-0'>
                              {t('outOfStock')}
                            </Badge>
                          )}
                          <span className='text-muted-foreground shrink-0 text-xs tabular-nums'>
                            {formatAdjustment(Number(option.priceAdjustment ?? 0), currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}

            {editing === 'new' && (
              <div>
                {sortedGroups.length > 0 && <Separator className='my-4' />}
                <GroupEditor
                  itemId={itemId}
                  group={null}
                  existingCount={groups.length}
                  onDone={() => setEditing(null)}
                  onSaved={invalidate}
                />
              </div>
            )}

            {drafts.length > 0 && (
              <div
                className={cn(
                  'border-primary/30 bg-primary/5 space-y-3 rounded-lg border p-3',
                  (sortedGroups.length > 0 || editing === 'new') && 'mt-4'
                )}
              >
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-primary flex items-center gap-1 text-xs'>
                    <NinjaMark className='size-3.5 shrink-0' />
                    {t('assistSuggestedCustomizations')}
                  </p>
                  <div className='flex shrink-0 gap-1'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='text-muted-foreground h-7'
                      disabled={addingDraft != null}
                      onClick={() => setDrafts([])}
                    >
                      {t('discardAll')}
                    </Button>
                    <Button
                      type='button'
                      size='sm'
                      className='h-7'
                      disabled={addingDraft != null || editingDraft != null}
                      onClick={() => addDrafts(drafts.map((_, i) => i))}
                    >
                      {addingDraft === 'all' && <Spinner className='size-3.5' />}
                      {t('addAll')}
                    </Button>
                  </div>
                </div>
                {drafts.map((draft, index) =>
                  editingDraft === index ? (
                    <GroupEditor
                      key={index}
                      itemId={itemId}
                      group={null}
                      initial={draft}
                      existingCount={groups.length}
                      onDone={() => setEditing(null)}
                      onSaved={() => {
                        discardDraft(index)
                        invalidate()
                      }}
                    />
                  ) : (
                    <DraftCard
                      key={index}
                      draft={draft}
                      actions={
                        <DraftActions
                          name={localized(draft.name)}
                          adding={addingDraft === index || addingDraft === 'all'}
                          disabled={addingDraft != null}
                          onAdd={() => addDrafts([index])}
                          onEdit={() => setEditing({ draft: index })}
                          onDiscard={() => discardDraft(index)}
                        />
                      }
                    />
                  )
                )}
              </div>
            )}
          </div>
        )}

        {editing !== 'new' && (
          <div
            className={cn('flex gap-2', (sortedGroups.length > 0 || editing != null || drafts.length > 0) && 'mt-6')}
          >
            <Button
              variant='outline'
              className='text-muted-foreground hover:text-foreground flex-1 border-dashed'
              onClick={() => setEditing('new')}
            >
              <Plus />
              {t('addCustomization')}
            </Button>
            {assist.available && (
              <AiButton
                className='h-9'
                pending={assist.isPending}
                disabled={addingDraft != null}
                onClick={askAssistant}
              >
                {t('assistSuggest')}
              </AiButton>
            )}
          </div>
        )}
        {editing !== 'new' && assist.available && (
          <Input
            className='mt-2'
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 300))}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (!assist.isPending && addingDraft == null) void askAssistant()
            }}
            placeholder={t('assistCustomizationsNotePlaceholder')}
            aria-label={t('assistCustomizationsNote')}
            disabled={assist.isPending}
          />
        )}
        <RemovedChoices itemId={itemId} />
      </div>

      <ConfirmDialog
        open={!!deletingGroup}
        onOpenChange={() => setDeletingGroup(null)}
        title={t('deleteCustomizationConfirm')}
        desc={t('deleteItemConfirmation', { name: localized(deletingGroup?.name) })}
        destructive
        confirmText={t('delete')}
        handleConfirm={() =>
          deletingGroup &&
          deleteGroup.mutate({
            path: { id: itemId, customizationId: Number(deletingGroup.id) },
          })
        }
        isLoading={deleteGroup.isPending}
      />
    </>
  )
}
