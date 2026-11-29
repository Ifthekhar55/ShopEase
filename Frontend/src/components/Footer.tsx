import { Link } from "react-router-dom";
import { ShoppingBag, Mail, Phone, MapPin } from "lucide-react";
import { SITE } from "../lib/site";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link className="logo" to="/" aria-label="ShopEase home">
            <ShoppingBag size={26} strokeWidth={2.4} />
            <span>
              Shop<span className="logo-accent">Ease</span>
            </span>
          </Link>
          <p>Shopping made simple, stylish, and easy. Free delivery across Bangladesh.</p>
        </div>

        <nav className="footer-col" aria-label="Shop">
          <h4>Shop</h4>
          <Link to="/shop">All products</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/wishlist">Wishlist</Link>
        </nav>

        <nav className="footer-col" aria-label="Account">
          <h4>Account</h4>
          <Link to="/account">Account settings</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/contact">Help and FAQ</Link>
        </nav>

        <div className="footer-col">
          <h4>Contact</h4>
          <a href={`mailto:${SITE.email}`}>
            <Mail size={15} /> {SITE.email}
          </a>
          <a href={SITE.phoneHref}>
            <Phone size={15} /> {SITE.phoneDisplay}
          </a>
          <span>
            <MapPin size={15} /> {SITE.address}
          </span>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} ShopEase. All rights reserved.</span>
      </div>
    </footer>
  );
}
