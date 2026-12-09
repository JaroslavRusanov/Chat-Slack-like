import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { Modal, FormGroup } from 'react-bootstrap';
import { useRemoveChannelMutation } from '../../store/api';
import defaultChannel from '../../utils/defaultChannel';
import type { ModalProps } from './types';

const Remove = ({
  modalType,
  closeModal,
  activeChannnelClick,
}: ModalProps) => {
  const [removeChannel] = useRemoveChannelMutation();
  const { t } = useTranslation();

  if (!modalType.currentChannel) return null;

  const currentChannelId = modalType.currentChannel.id;

  const handleDelete = async () => {
    try {
      const delChannel = await removeChannel(currentChannelId);
      activeChannnelClick(defaultChannel);
      if (delChannel.error && 'status' in delChannel.error && delChannel.error.status === 401) {
        toast.error(t('toastify.error.authErr'));
      } else {
        toast.success(t('toastify.success.channel.remove'));
      }
      closeModal();
    } catch (err: unknown) {
      toast.error(t('toastify.error.connectionErr'));
      throw err;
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
