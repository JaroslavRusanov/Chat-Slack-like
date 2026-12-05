import type { ComponentType } from 'react'
import Add from './Add'
import Remove from './Remove'
import Rename from './Rename'
import type { ModalProps, ModalType } from './types'

const modals: Record<ModalType, ComponentType<ModalProps>> = {
  adding: Add,
  removing: Remove,
  renaming: Rename,
}

const getModal = (modalName: ModalType) => modals[modalName]

export default getModal
