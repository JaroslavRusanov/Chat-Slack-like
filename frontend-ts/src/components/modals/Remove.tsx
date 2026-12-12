import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { Modal, FormGroup } from 'react-bootstrap';
import { useRemoveChannelMutation } from '../../store/api';
import { useAppDispatch } from '../../store/hooks';
import { removeChannelAndSelectFallback } from '../../store/thunks';
import type { ModalProps } from './types';

const Remove = ({
  modalType,
  closeModal,
}: ModalProps) => {
  const [removeChannel] = useRemoveChannelMutation();
  const dispatch = useAppDispatch();
  const { t } = useTranslation();

  if (!modalType.currentChannel) return null;

  const currentChannelId = modalType.currentChannel.id;

  const handleDelete = async () => {
    try {
      const delChannel = await removeChannel(currentChannelId);
      if (delChannel.error) {
        if ('status' in delChannel.error && delChannel.error.status === 401) {
          toast.error(t('toastify.error.authErr'));
        } else {
          toast.error(t('toastify.error.connectionErr'));
        }
        return;
      }
      dispatch(removeChannelAndSelectFallback(currentChannelId));
      toast.success(t('toastify.success.channel.remove'));
      closeModal();
    } catch {
      toast.error(t('toastify.error.connectionErr'));
    }
  };

  return (
    <Modal show onHide={closeModal} centered>
      <Modal.Header closeButton>
        <Modal.Title>{t('modal.remove.title')}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="lead">{t('modal.remove.body')}</p>
        <FormGroup className="d-flex justify-content-end">
          <button type="button" className="me-2 btn btn-secondary" onClick={closeModal}>{t('modal.remove.cancelButton')}</button>
          <button type="button" className="btn btn-danger" onClick={() => { void handleDelete(); }}>{t('modal.remove.removeButton')}</button>
        </FormGroup>
      </Modal.Body>
    </Modal>
  );
};

export default Remove;
