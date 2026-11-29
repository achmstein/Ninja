import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GripVertical, Pencil, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { type CatalogItemDto, type ItemCustomization, type ItemCustomizationDto } from '@ninja/api/catalog'
import { useCurrencyLabel } from '@/lib/currency'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { AiButton } from '@/components/ai-button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { toLocalizedValue } from '@/components/localized-input'
import { NinjaMark } from '@/components/ninja-mark'
import { useCustomizationsAssist } from '@/features/assistant/assist/use-customizations-assist'
import { createCustomizationMutation, deleteCustomizationMutation, updateCustomizationMutation } from '../api/mutations'
import { getItemCustomizationsOptions } from '../api/queries'
import {
  bodyFromDraft,
  ChoiceGlyph,
  DraftCard,
  formatAdjustment,
  fromProposal,
  type DraftGroup,
} from './customization-draft'
import { GroupEditor } from './group-editor'

type CustomizationsSectionProps = {
  item: CatalogItemDto
}

/** Rebuilds the full replace-all-options body the update endpoint expects. */
function bodyFromDto(itemId: number, group: ItemCustomizationDto, displayOrder: number): ItemCustomization {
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
export function CustomizationsSection({ item }: CustomizationsSectionProps) {
  const t = useT()
  const currency = useCurrencyLabel()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const itemId = Number(item.id)

  // null = browsing, 'new' = creating, number = editing that group id,
  // { draft } = editing one of the assistant's proposals before adding it
  const [editing, setEditing] = useState<number | 'new' | { draft: number } | null>(null)
  const [deletingGroup, setDeletingGroup] = useState<ItemCustomizationDto | null>(null)

  // The assistant's proposals wait here until each is added or discarded;
  // asking again replaces them
  const assist = useCustomizationsAssist()
  const [drafts, setDrafts] = useState<DraftGroup[]>([])
  // The owner's own word to the assistant: what to propose, followed over the menu's examples
  const [note, setNote] = useState('')
  const [addingDraft, setAddingDraft] = useState<number | 'all' | null>(null)
  const editingDraft = editing !== null && typeof editing === 'object' ? editing.draft : null

  // Drag-to-reorder: grip arms the drag, drop persists the new order
  const [dragArmedId, setDragArmedId] = useState<number | null>(null)
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [dropTargetId, setDropTargetId] = useState<number | null>(null)
  // Applied immediately on drop so the list doesn't jump back while saving
  const [localOrder, setLocalOrder] = useState<number[] | null>(null)

  const { data: groups = [], isLoading } = useQuery({
    ...getItemCustomizationsOptions({
      path: { id: itemId },
    }),
  })

  const sortedGroups = [...groups].sort((a, b) => {
    if (localOrder) {
      const ai = localOrder.indexOf(Number(a.id))
      const bi = localOrder.indexOf(Number(b.id))
      if (ai !== -1 && bi !== -1) return ai - bi
    }
    return Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0)
  })

  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey: [{ _id: 'getItemCustomizations' }],
    })
    queryClient.invalidateQueries({ queryKey: [{ _id: 'listItems' }] })
  }

  const deleteGroup = useMutation({
    ...deleteCustomizationMutation(),
    onSuccess: () => {
      invalidate()
      toast.success(t('customizationDeleted'))
      setDeletingGroup(null)
    },
    onError: () => toast.error(t('failedToDeleteCustomization')),
  })

  const reorderGroup = useMutation(updateCustomizationMutation())
  const createGroup = useMutation(createCustomizationMutation())

  const askAssistant = async () => {
    try {
      const base = item.base ?? item
      const result = await assist.suggest({
        name: toLocalizedValue(item.name),
        description: toLocalizedValue(item.description),
        catalogTypeId: toNumber(item.catalogTypeId),
        price: toNumber(base.price),
        existingGroups: groups.map((group) => group.name),
        note,
      })
      setDrafts(result.groups.map(fromProposal))
      setEditing(null)
      if (result.groups.length === 0) toast.info(t('assistNothingToSuggest'))
      for (const warning of result.warnings) toast.warning(warning)
    } catch {
      // toasted by the hook
    }
  }

  const discardDraft = (index: number) => setDrafts((prev) => prev.filter((_, i) => i !== index))

  /** Saves the proposals at these positions, in order, after the groups the item has */
  const addDrafts = async (indexes: number[]) => {
    setAddingDraft(indexes.length === 1 ? indexes[0] : 'all')
    const added: number[] = []
    try {
      for (const [k, index] of indexes.entries()) {
        await createGroup.mutateAsync({
          path: { id: itemId },
          body: bodyFromDraft(itemId, drafts[index], groups.length + k),
        })
        added.push(index)
      }
      toast.success(t('customizationSaved'))
    } catch {
      toast.error(t('failedToSaveCustomization'))
    } finally {
      setAddingDraft(null)
      if (added.length > 0) {
        setDrafts((prev) => prev.filter((_, i) => !added.includes(i)))
        invalidate()
      }
    }
  }

  const handleDrop = async (targetId: number) => {
    const fromId = draggingId
    setDraggingId(null)
    setDropTargetId(null)
    setDragArmedId(null)
    if (fromId == null || fromId === targetId) return

    const ids = sortedGroups.map((g) => Number(g.id))
    const next = ids.filter((id) => id !== fromId)
    next.splice(next.indexOf(targetId), 0, fromId)
    setLocalOrder(next)

    try {
      // Persist only the groups whose position actually changed
      await Promise.all(
        next.map((id, index) => {
          const group = sortedGroups.find((g) => Number(g.id) === id)!
          if (Number(group.displayOrder ?? 0) === index) return null
          return reorderGroup.mutateAsync({
            path: { id: itemId, customizationId: id },
            body: bodyFromDto(itemId, group, index),
          })
        })
      )
      invalidate()
      toast.success(t('orderSavedSuccess'))
    } catch {
      setLocalOrder(null)
      invalidate()
      toast.error(t('failedToSaveOrder'))
    }
  }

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
      </div>

      <ConfirmDialog
        open={!!deletingGroup}
        onOpenChange={() => setDeletingGroup(null)}
        title={t('deleteCustomizationConfirm')}
        desc={`${t('deleteItemConfirmation', { name: localized(deletingGroup?.name) })} ${t('cannotBeUndone')}`}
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

/** Add / edit / discard, on one of the assistant's proposals. */
function DraftActions({
  name,
  adding,
  disabled,
  onAdd,
  onEdit,
  onDiscard,
}: {
  name: string
  adding: boolean
  disabled: boolean
  onAdd: () => void
  onEdit: () => void
  onDiscard: () => void
}) {
  const t = useT()
  return (
    <>
      <Button type='button' size='sm' className='h-7' disabled={disabled} onClick={onAdd}>
        {adding && <Spinner className='size-3.5' />}
        {t('add')}
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='size-7'
        aria-label={`${t('edit')} ${name}`}
        disabled={disabled}
        onClick={onEdit}
      >
        <Pencil className='h-3.5 w-3.5' />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='hover:text-destructive size-7'
        aria-label={`${t('discard')} ${name}`}
        disabled={disabled}
        onClick={onDiscard}
      >
        <X className='h-3.5 w-3.5' />
      </Button>
    </>
  )
}
