import { getRouteApi } from '@tanstack/react-router'
import { type CatalogItemDto, type CatalogTypeDto } from '@ninja/api/catalog'
import { listCategoriesQueryKey, listItemsQueryKey } from './api/queries'

export const route = getRouteApi('/_authenticated/menu/')

export const ITEMS_KEY = listItemsQueryKey()

export const CATEGORIES_KEY = listCategoriesQueryKey()

export const NO_ITEMS: CatalogItemDto[] = []

export const NO_CATEGORIES: CatalogTypeDto[] = []
