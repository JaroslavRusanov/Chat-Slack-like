import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from 'react-router-dom';
import { useEffect } from 'react';
import { ToastContainer, Bounce } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import socket from './utils/socket';
import { useAppDispatch } from './store/hooks';
import AuthProvider from './auth/AuthProvider';
import AuthButton from './auth/AuthButton';
import PrivateRoute from './auth/PrivateRoute';
import Login from './Pages/Login/Login';
import NotFound from './Pages/NotFound/NotFound';
import Chat from './Pages/Chat/Chat';
import Signup from './Pages/Signup/Signup';
import LanguageSwitcher from './components/LanguageSwitcher/LanguageSwitcher';
import './locales/i18n';
import { addMessage } from './store/Slices/messages';
import { addChannel, removeChannel, updateChannel } from './store/Slices/channels';
import { setActiveChannel } from './store/Slices/activeChannel';
import type { Message, Channel, RemovedChannel } from './store/types';
import defaultChannel from './utils/defaultChannel';

const App = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    socket.on('newMessage', (payload: Message) => {
      dispatch(addMessage(payload));
    });
    socket.on('newChannel', (payload: Channel) => {
      dispatch(addChannel(payload));
    });
    socket.on('removeChannel', (payload: RemovedChannel) => {
      dispatch(removeChannel(payload.id));
      dispatch(setActiveChannel(defaultChannel));
    });
    socket.on('renameChannel', (payload: Channel) => {
      dispatch(updateChannel({ id: payload.id, changes: { name: payload.name } }));
    });

    return () => {
      socket.off();
    };
  }, [dispatch]);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="h-100" id="chat">
          <ToastContainer
            position="top-right"
            autoClose={5000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
            transition={Bounce}
          />
          <div className="d-flex flex-column h-100">
            <nav className="shadow-sm navbar navbar-expand-lg navbar-light bg-white">
              <div className="container">
                <Link className="navbar-brand" to="/">Hexlet Chat</Link>
                <div className="d-flex align-items-center gap-2 ms-auto">
                  <LanguageSwitcher />
                  <AuthButton />
                </div>
              </div>
            </nav>
            <Routes>
              <Route path="*" element={<NotFound />} />
              <Route path="login" element={<Login />} />
              <Route path="signup" element={<Signup />} />
              <Route
                path="/"
                element={(
                  <PrivateRoute>
                    <Chat />
                  </PrivateRoute>
                )}
              />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
