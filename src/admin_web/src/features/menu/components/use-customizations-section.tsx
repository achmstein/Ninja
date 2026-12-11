import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ItemCustomizationDto } from '@ninja/api/catalog'
import { allOf } from '@ninja/web-core/query-keys'
import { useCurrencyLabel } from '@/lib/currency'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { toLocalizedValue } from '@/components/localized-input'
import { useCustomizationsAssist } from '@/features/assistant/public'
import {
  createCustomizationMutation,
  deleteCustomizationMutation,
  restoreCustomizationMutation,
  updateCustomizationMutation,
} from '../api/mutations'
import {
  getDeletedCustomizationsQueryKey,
  getItemCustomizationsOptions,
  getItemCustomizationsQueryKey,
  getPriceChangesQueryKey,
  listItemsQueryKey,
} from '../api/queries'
import { bodyFromDraft, fromProposal, type DraftGroup } from './customization-draft'
import { type CustomizationsSectionProps, bodyFromDto } from './customizations-section'

/** The item's customizations as edited: the groups and their options as drafts, what changed, ordering them and saving each */
export function useCustomizationsSection({ item }: CustomizationsSectionProps) {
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
      queryKey: allOf(getItemCustomizationsQueryKey),
    })
    queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
    queryClient.invalidateQueries({ queryKey: allOf(getPriceChangesQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getDeletedCustomizationsQueryKey) })
  }

  // A removed choice is kept with its options, so the toast can put it back
  const restoreGroup = useMutation({
    ...restoreCustomizationMutation(),
    onSuccess: () => {
      invalidate()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })

  const deleteGroup = useMutation({
    ...deleteCustomizationMutation(),
    onSuccess: (_data, variables) => {
      invalidate()
      toast.success(t('customizationDeleted'), {
        action: { label: t('undo'), onClick: () => restoreGroup.mutate({ path: variables.path }) },
      })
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
  return {
    t,
    currency,
    localized,
    queryClient,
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
    setAddingDraft,
    editingDraft,
    dragArmedId,
    setDragArmedId,
    draggingId,
    setDraggingId,
    dropTargetId,
    setDropTargetId,
    localOrder,
    setLocalOrder,
    groups,
    isLoading,
    sortedGroups,
    invalidate,
    deleteGroup,
    reorderGroup,
    createGroup,
    askAssistant,
    discardDraft,
    addDrafts,
    handleDrop,
  }
}
