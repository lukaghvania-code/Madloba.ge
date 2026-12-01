import { getCategoryTree } from "@/lib/data/catalog";
import { getCartCount } from "@/lib/data/commerce";
import { getCurrentUser, getSellerForUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import type { Locale } from "@/lib/i18n/config";
import { HeaderBar, type HeaderLabels } from "@/components/header-client";

export async function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const categories = getCategoryTree(locale);
  const user = await getCurrentUser();
  const seller = user ? getSellerForUser(user.id) : null;
  const cartCount = await getCartCount();

  const labels: HeaderLabels = {
    searchPlaceholder: shop.nav.searchPlaceholder,
    search: shop.nav.searchButton,
    categories: shop.nav.allCategories,
    browseAll: shop.common.viewAll,
    login: shop.common.signIn,
    register: shop.common.signUp,
    account: shop.account.title,
    myOrders: shop.account.orders,
    sellerDashboard: shop.seller.dashboard,
    admin: t.common.admin,
    logout: shop.common.signOut,
    menu: shop.nav.openMenu,
    close: shop.nav.closeMenu,
    favorites: shop.nav.favorites,
    cart: shop.nav.cart,
    sell: shop.nav.sell,
    help: shop.nav.help,
    deals: shop.nav.deals,
    language: shop.nav.language,
    themeLight: shop.nav.themeToLight,
    themeDark: shop.nav.themeToDark,
    freeDelivery: shop.product.deliveryFree.replace("{amount}", "150"),
  };

  return (
    <HeaderBar
      locale={locale}
      categories={categories.map((category) => ({
        id: category.id,
        slug: category.slug,
        name: category.name,
        icon: category.icon,
        count: category.count,
        children: category.children.map((child) => ({
          id: child.id,
          slug: child.slug,
          name: child.name,
          icon: child.icon,
          count: child.count,
          children: [],
        })),
      }))}
      labels={labels}
      user={
        user
          ? {
              name: user.full_name,
              role: user.role,
              hasSeller: Boolean(seller),
            }
          : null
      }
      cartCount={cartCount}
    />
  );
}
