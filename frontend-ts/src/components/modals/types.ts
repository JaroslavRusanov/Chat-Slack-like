import type { Dispatch, SetStateAction } from 'react'
import type { Channel } from '../../store/types'

export type ModalType = 'adding' | 'removing' | 'renaming'

export interface ModalState {
  type: ModalType | null
  currentChannel: Channel | null
}

export interface ValidationState {
  isInvalid: boolean
  error: string
}

export interface ModalProps {
  modalType: ModalState
  closeModal: () => void
  activeChannnelClick: (channel: Channel) => void // имя с тремя «n» сохраняем как в плане
  errorValidation: ValidationState
  setErrorValidation: Dispatch<SetStateAction<ValidationState>>
}
