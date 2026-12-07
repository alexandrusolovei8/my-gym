import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { routes } from './routes';

// Served from a sub-path on GitHub Pages ('/my-gym/'); '/' everywhere else.
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });

function App() {
  return <RouterProvider router={router} />;
}

export default App;
