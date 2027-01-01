# Products and stock from the warehouse

The owner keeps the goods in a warehouse program that writes an `.xlsx` file. One command of the CMS reads that file: `pnpm --filter cms warehouse <file>`, in `apps/cms/scripts/warehouse`.

The file holds purchase prices, and this repository is public. The command reads only the columns «کد»، «گروه»، «نام»، «واحد اصلی»، «موجودی»، «بارکد» and «قیمت فروش», found by their title. Keep the file and every report outside the repository.

## Commands

Look first. This writes nothing and prints the report:

```bash
pnpm --filter cms warehouse /path/to/goods.xlsx --report /path/to/report.md
```

| Option | Effect |
| --- | --- |
| none | Dry run: reads the file and the shop, prints the report, writes nothing |
| `--write` | Stores new products as drafts and updates the ones that the shop has |
| `--sync-stock --exported-at 2026-12-31T18:30:00+03:30` | Also takes over the stock. The time is the moment at which the warehouse program wrote the file, with its offset |
| `--report <file>` | Also writes the report to a file, which must lie outside the repository |
| `--publish` | Publishes drafts with stock, a category and a valid price. Only for a shop on your machine: it is refused in production and for a database on another host |

Paths are whole paths. On the server the folder of the file is mounted into a container that runs once:

```bash
docker compose -p <service name of the compose> -f docker-compose.prod.yml run --rm -v /srv/warehouse:/warehouse:ro cms pnpm --filter cms warehouse /warehouse/goods.xlsx
```

## What a run changes

The key is the code of the warehouse, stored as the SKU of the model. A second run with the same file changes nothing.

| Data | New product | Product that the shop has |
| --- | --- | --- |
| Title, link, category | From the file: clean Persian, the category of the group | Never |
| Brand, photos, sale, status | Empty, `draft` | Never |
| Price | Rial divided by 10 | Updated |
| Barcodes, source | From the file | Updated |
| Stock | The count, at least 0 | Only with `--sync-stock` |

- **Price under 1,000 Rial.** It is a gap in the file. A new product gets a model that is switched off, and a later file with a good price switches it on. The good price of a product is never replaced by such a one.
- **Price that is not above the sale.** The price stays, and the report names the product. End the sale in the panel first, then run again.
- **Barcodes.** One bad part refuses the barcodes of the whole row, because half a barcode finds another product.
- **Weighed goods** (unit «کیلو») and **«دخانیات»** stay drafts. Tobacco has no category until the owner confirms that the shop may sell it online.
- **A product that the file no longer names** stays as it is. The report lists it.
- **Brands.** The report proposes names. Nothing is made from them: staff create the brand and choose it.

## Stock

New stock = the count of the file − the units of orders that hold stock and had not left the shop at the time of the file, at least 0.

This is right only while staff enter an online order in the warehouse program **when they ship it**. If they enter it earlier, those units are taken off twice and the shop shows too little. A later entry takes them off too late, and the shop may sell what is gone.

The command takes the same locks as an order, so customers can buy while it runs. It sends one message to the storefront and asks for one rebuild of the search at its end, also when it fails half way: the batches before the failure are stored, and the next run goes on from there.

## Where the rules stand

| Rule | File in `apps/cms/scripts/warehouse` |
| --- | --- |
| Groups and categories | `categories.ts` |
| Columns | `columns.ts` |
| Price, barcodes, title, link | `product.ts` |
| Name of the model | `net-content.ts` |
| What is updated and what is left | `plan.ts` |
| Open orders and the count | `applyStockCounts` in `apps/cms/src/modules/catalog/stock.service.ts` |

A group that nobody has mapped gives products without a category. The report shows it as «گروه ناشناخته»: add it to `categories.ts`.
