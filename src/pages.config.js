import DuckpinCalculator from './pages/DuckpinCalculator';
import Home from './pages/Home';
import __Layout from './Layout.jsx';


export const PAGES = {
    "DuckpinCalculator": DuckpinCalculator,
    "Home": Home,
}

export const pagesConfig = {
    mainPage: "DuckpinCalculator",
    Pages: PAGES,
    Layout: __Layout,
};
