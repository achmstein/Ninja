import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { type CatalogItemDto, type CatalogTypeDto } from '@ninja/api/catalog'
import { useFeatures } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { useStockRuleBadges } from '@/features/inventory/public'
import {
  deleteCategoryMutation,
  deleteItemMutation,
  restoreItemMutation,
  reorderCategoriesMutation,
  reorderItemsMutation,
  toggleItemAvailabilityMutation,
} from './api/mutations'
import {
  getDeletedItemsQueryKey,
  listCategoriesOptions,
  listCategoriesQueryKey,
  listItemsOptions,
  listItemsQueryKey,
} from './api/queries'
import { type ItemSheetState } from './components/item-sheet'
import { type Section } from './index'
import { CATEGORIES_KEY, ITEMS_KEY, NO_CATEGORIES, NO_ITEMS, route } from './index-model'
import { useMenuScan } from './use-menu-scan'
import { useScanUndo } from './use-scan-undo'

/** The menu page's state: the categories and items, the search and filters, the order they are dragged into, and the item sheet open */
export function useMenuManagement() {
  const t = useT()
  const localized = useLocalized()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const queryClient = useQueryClient()

  const photos = search.view === 'photos'
  const [sheet, setSheet] = useState<ItemSheetState>(null)
  const [deleteItem, setDeleteItem] = useState<CatalogItemDto | null>(null)
  const [categoryDialog, setCategoryDialog] = useState<{
    category: CatalogTypeDto | null
  } | null>(null)
  const [deleteCategory, setDeleteCategory] = useState<CatalogTypeDto | null>(null)

  // The menu's pages (photos or a PDF) become a proposal the review sheet
  // saves as categories and items; hidden when the assistant is not set up
  const scan = useMenuScan()
  const scanInputRef = useRef<HTMLInputElement>(null)

  const itemsQuery = useQuery(listItemsOptions())
  const items = itemsQuery.data ?? NO_ITEMS
  const features = useFeatures()
  // Which items the storeroom tracks, and what a sale of each costs here
  const stockRules = useStockRuleBadges(items)
  const [trackOpen, setTrackOpen] = useState(false)
  const [deletedOpen, setDeletedOpen] = useState(false)
  const [deleteManyOpen, setDeleteManyOpen] = useState(false)
  // A saved scan is taken back whole: from its toast, or later from More
  const scanUndo = useScanUndo()
  const [undoScanOpen, setUndoScanOpen] = useState(false)
  const untracked = useMemo(() => items.filter((item) => !stockRules.has(toNumber(item.id))), [items, stockRules])
  const categoriesQuery = useQuery(listCategoriesOptions())
  const categories = categoriesQuery.data ?? NO_CATEGORIES
  const orderedCategories = useMemo(
    () => [...categories].sort((a, b) => toNumber(a.displayOrder) - toNumber(b.displayOrder)),
    [categories]
  )

  const query = (search.q ?? '').trim().toLowerCase()
  const sections = useMemo<Section[]>(() => {
    const matches = (item: CatalogItemDto) =>
      !query ||
      (item.name?.en ?? '').toLowerCase().includes(query) ||
      (item.name?.ar ?? '').toLowerCase().includes(query)
    const byOrder = (a: CatalogItemDto, b: CatalogItemDto) =>
      toNumber(a.displayOrder) - toNumber(b.displayOrder) || localized(a.name).localeCompare(localized(b.name))
    const known = new Set(categories.map((c) => toNumber(c.id)))
    const result: Section[] = orderedCategories.map((category) => ({
      category,
      items: items
        .filter((i) => toNumber(i.catalogTypeId) === toNumber(category.id))
        .filter(matches)
        .sort(byOrder),
    }))
    const orphans = items
      .filter((i) => !known.has(toNumber(i.catalogTypeId)))
      .filter(matches)
      .sort(byOrder)
    if (orphans.length > 0) result.push({ category: null, items: orphans })
    // While searching, only categories with a hit are worth the space
    return query ? result.filter((s) => s.items.length > 0) : result
  }, [items, categories, orderedCategories, query, localized])

  const invalidateItems = () => queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
  const invalidateCategories = () => queryClient.invalidateQueries({ queryKey: listCategoriesQueryKey() })

  // Availability flips optimistically: update the cached list first, roll
  // back if the server rejects it.
  const toggleAvailability = useMutation({
    ...toggleItemAvailabilityMutation(),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ITEMS_KEY })
      const previous = queryClient.getQueryData<CatalogItemDto[]>(ITEMS_KEY)
      queryClient.setQueryData<CatalogItemDto[]>(ITEMS_KEY, (old) =>
        old?.map((item) =>
          Number(item.id) === variables.path.id ? { ...item, isAvailable: variables.body?.isAvailable ?? false } : item
        )
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ITEMS_KEY, context.previous)
      }
      toast.error(t('failedToUpdateAvailability'))
    },
    onSettled: () => invalidateItems(),
  })

  // Deleting moves the item to the Deleted list, so the toast can take it back
  const restoreItemMut = useMutation({
    ...restoreItemMutation(),
    onSuccess: () => {
      invalidateItems()
      queryClient.invalidateQueries({ queryKey: getDeletedItemsQueryKey() })
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })

  const deleteItemMut = useMutation({
    ...deleteItemMutation(),
    onSuccess: (_data, variables) => {
      invalidateItems()
      queryClient.invalidateQueries({ queryKey: getDeletedItemsQueryKey() })
      toast.success(t('itemDeleted'), {
        action: { label: t('undo'), onClick: () => restoreItemMut.mutate({ path: variables.path }) },
      })
      setDeleteItem(null)
      setSheet(null)
    },
    onError: () => toast.error(t('failedToDeleteItem')),
  })

  const deleteCategoryMut = useMutation({
    ...deleteCategoryMutation(),
    onSuccess: () => {
      invalidateCategories()
      toast.success(t('categoryDeletedSuccess'))
      setDeleteCategory(null)
    },
    onError: () => toast.error(t('failedToDeleteCategory')),
  })

  // Reorders are applied to the cache as the drop lands, so nothing snaps
  // back while the request is in flight; a failure refetches the truth. A
  // drop made by mistake is put back from its toast, the old order sent again.
  const reorderCategoriesMut = useMutation({
    ...reorderCategoriesMutation(),
    onError: () => {
      toast.error(t('somethingWentWrong'))
      invalidateCategories()
    },
  })

  const reorderItemsMut = useMutation({
    ...reorderItemsMutation(),
    onError: () => {
      toast.error(t('somethingWentWrong'))
      invalidateItems()
    },
  })

  const sensors = useSensors(
    // A few pixels of travel before a drag starts, so a plain click on the
    // grip does nothing surprising
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const onCategoryDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = orderedCategories.findIndex((c) => `cat-${c.id}` === active.id)
    const to = orderedCategories.findIndex((c) => `cat-${c.id}` === over.id)
    if (from < 0 || to < 0) return
    const before = orderedCategories.map((c, displayOrder) => ({ ...c, displayOrder }))
    const next = arrayMove(orderedCategories, from, to).map((c, displayOrder) => ({ ...c, displayOrder }))
    const send = (list: CatalogTypeDto[]) => {
      queryClient.setQueryData<CatalogTypeDto[]>(CATEGORIES_KEY, list)
      return reorderCategoriesMut.mutateAsync({
        body: { items: list.map((c) => ({ id: c.id, displayOrder: c.displayOrder })) },
      })
    }
    send(next).then(
      () => toast.success(t('orderSaved'), { action: { label: t('undo'), onClick: () => void send(before) } }),
      () => undefined
    )
  }

  const onItemDragEnd = (section: Section, { active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = section.items.findIndex((i) => `item-${i.id}` === active.id)
    const to = section.items.findIndex((i) => `item-${i.id}` === over.id)
    if (from < 0 || to < 0) return
    const before = section.items.map((i, displayOrder) => ({ ...i, displayOrder }))
    const next = arrayMove(section.items, from, to).map((i, displayOrder) => ({
      ...i,
      displayOrder,
    }))
    const send = (list: CatalogItemDto[]) => {
      const order = new Map(list.map((i) => [toNumber(i.id), i.displayOrder]))
      queryClient.setQueryData<CatalogItemDto[]>(ITEMS_KEY, (old) =>
        old?.map((i) => (order.has(toNumber(i.id)) ? { ...i, displayOrder: order.get(toNumber(i.id)) } : i))
      )
      return reorderItemsMut.mutateAsync({
        body: { items: list.map((i) => ({ id: i.id, displayOrder: i.displayOrder })) },
      })
    }
    send(next).then(
      () => toast.success(t('orderSaved'), { action: { label: t('undo'), onClick: () => void send(before) } }),
      () => undefined
    )
  }

  const setAvailable = (item: CatalogItemDto, isAvailable: boolean) =>
    toggleAvailability.mutate({
      path: { id: Number(item.id) },
      body: { isAvailable },
    })

  const openItem = (item: CatalogItemDto) => setSheet({ mode: 'edit', itemId: toNumber(item.id) })
  const newItem = (categoryId?: number) => setSheet({ mode: 'create', categoryId })

  // A filtered list has no complete order to save, so dragging waits
  const dragDisabled = query !== ''
  return {
    t,
    localized,
    search,
    navigate,
    queryClient,
    photos,
    sheet,
    setSheet,
    deleteItem,
    setDeleteItem,
    categoryDialog,
    setCategoryDialog,
    deleteCategory,
    setDeleteCategory,
    scan,
    scanInputRef,
    itemsQuery,
    items,
    features,
    stockRules,
    trackOpen,
    setTrackOpen,
    deletedOpen,
    setDeletedOpen,
    deleteManyOpen,
    setDeleteManyOpen,
    scanUndo,
    undoScanOpen,
    setUndoScanOpen,
    untracked,
    categoriesQuery,
    categories,
    orderedCategories,
    query,
    sections,
    invalidateItems,
    invalidateCategories,
    toggleAvailability,
    deleteItemMut,
    deleteCategoryMut,
    reorderCategoriesMut,
    reorderItemsMut,
    sensors,
    onCategoryDragEnd,
    onItemDragEnd,
    setAvailable,
    openItem,
    newItem,
    dragDisabled,
  }
}
