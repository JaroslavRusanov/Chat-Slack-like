import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-bootstrap';
import { useFormik } from 'formik';
import { useAddMessageMutation } from '../../store/api';
import MessageInputButton from '../../assets/MessageInputButtonSVG';

interface MessageInputProps {
  inputEl: RefObject<HTMLInputElement | null>;
  channelID: string | undefined;
}

const MessageInput = ({ inputEl, channelID }: MessageInputProps) => {
  const { t } = useTranslation();
  const [addMessage, { isLoading }] = useAddMessageMutation();
  const username = localStorage.getItem('userName');

  const formik = useFormik({
    initialValues: { body: '' },
    onSubmit: async (values) => {
      if (!channelID || !values.body.trim()) return;
      try {
        const newMessage = {
          body: values.body,
          channelID,
          username: username ?? '',
        };
        await addMessage(newMessage);
        formik.resetForm();
      } catch (err: unknown) {
        console.error(err);
      }
    },
  });

  return (
    <div className="mt-auto px-5 py-3">
      <Form
        noValidate
        className="py-1 border rounded-2"
        onSubmit={formik.handleSubmit}
      >
        <div className="input-group has-validation">
          <Form.Control
            id="body"
            name="body"
            required
            aria-label={t('messageInput.label')}
            placeholder={t('messageInput.placeholder')}
            className="border-0 p-0 ps-2 form-control"
            onChange={formik.handleChange}
            value={formik.values.body}
            ref={inputEl}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-group-vertical"
          >
            <MessageInputButton />
            <span className="visually-hidden">{t('messageInput.button')}</span>
          </button>
        </div>
      </Form>
    </div>
  );
};

export default MessageInput;
