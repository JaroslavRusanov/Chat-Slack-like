import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import filter from '../../utils/profanity';
import { toast } from 'react-toastify';
import { useFormik } from 'formik';
import { object, string, ValidationError } from 'yup';
import { Modal, Form, Button } from 'react-bootstrap';
import { useEditChannelMutation, useGetChannelsQuery } from '../../store/api';
import type { ModalProps } from './types';

const Rename = ({
  modalType,
  closeModal,
  errorValidation,
  setErrorValidation,
  activeChannnelClick,
}: ModalProps) => {
  const [editChannel] = useEditChannelMutation();
  const { data } = useGetChannelsQuery();
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const formik = useFormik<{ body: string }>({
    initialValues: {
      body: '',
    },
    onSubmit: async (values) => {
      const channelsNames = Object.entries(data ?? []).map(([, { name }]) => name);
      try {
        const channelSchema = object({
          body: string()
            .min(3, t('modal.validation.range'))
            .max(20, t('modal.validation.range'))
            .notOneOf(channelsNames, t('modal.validation.notOneOf')),
        });
        await channelSchema.validate(values);
        const filteredName = filter.clean(values.body);
        const newName = await editChannel({ id: currentChannelId, name: filteredName });
        if (newName.data) {
          activeChannnelClick(newName.data);
        }
        setErrorValidation({ isInvalid: false, error: '' });
        if (newName.error && 'status' in newName.error && newName.error.status === 401) {
          toast.error(t('toastify.error.authErr'));
        } else {
          toast.success(t('toastify.success.channel.rename'));
        }
        closeModal();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        setErrorValidation({ isInvalid: true, error: message });
        if (!(err instanceof ValidationError)) {
          toast.error(t('toastify.error.connectionErr'));
        }
      }
    },
  });

  if (!modalType.currentChannel) return null;

  const currentChannelId = modalType.currentChannel.id;

  return (
    <Modal show onHide={closeModal} centered autoFocus={false}>
      <Modal.Header closeButton>
        <Modal.Title>{t('modal.rename.title')}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={formik.handleSubmit}>
        <Modal.Body>
          <Form.Group>
            <Form.Control
              ref={inputRef}
              id="renameChannel"
              name="body"
              type="text"
              data-testid="input-body"
              className="mb-2"
              onChange={formik.handleChange}
              value={formik.values.body}
              isInvalid={errorValidation.isInvalid}
            />
            <label htmlFor="renameChannel" className="visually-hidden">{t('modal.label')}</label>
            <div className="invalid-feedback">{errorValidation.error}</div>
            <div className="d-flex justify-content-end">
              <Button
                variant="secondary"
                type="button"
                className="me-2"
                onClick={closeModal}
              >
                {t('modal.rename.cancelButton')}
              </Button>
              <Button variant="primary" type="submit">{t('modal.rename.sendButton')}</Button>
            </div>
          </Form.Group>
        </Modal.Body>
      </Form>
    </Modal>
  );
};

export default Rename;
