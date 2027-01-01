# Lists as files: download, change, bring back

For the team of the shop. How it is built: `apps/cms/src/modules/data-exchange`.

## What goes out and comes in

| List | Download | Bring back | Who |
| --- | --- | --- | --- |
| «محصولات»: name, brand, categories, status, texts for Google | yes | yes, also new drafts | staff |
| «مدل‌های محصول»: names, barcodes, price, sale, stock, active | yes | yes, also new models | staff |
| «دسته‌بندی‌ها», «برندها» | yes | yes, also new ones | staff |
| «سفارش‌ها» with buyer, address, items and amounts | yes | no | admin |
| «مشتریان» | yes | no | admin |

Orders and customers never come back from a file: an order changes stock and money only through its own buttons. Passwords, sign-in data, payments, staff accounts and service keys are in no file.

## The round

1. Open the list, then the menu with three dots: «خروجی از همه (CSV)». With a filter or with chosen rows, the menu also offers only those.
2. Change cells in Excel or Google Sheets. Leave the column «نسخه (دست نزنید)» as it is. Delete the rows that you do not need: a row that is missing in the file changes and deletes nothing.
3. Save as «CSV UTF-8», not as `.xlsx`.
4. In the same menu: «ورود … از فایل». Choose the file and read the table with the value before and after of every cell. Nothing is stored yet.
5. Press «ثبت تغییرها». The file, the person, the time and every old value stay under «ورود از فایل».

A new entry is a new row with an empty version. A new product is always a draft: add its model and pictures, then publish it.

## What protects the data

- Only cells that differ from the download are written. A sale in the meantime keeps its stock when you changed only the price.
- When somebody changed the same cell after your download, the file is refused and the row is named.
- One wrong row stops the whole file. There is no half import.
- The save stores exactly what the preview showed. If the shop changed between the two, choose the file again.
- The link of a page, the warehouse code of a model and its product cannot be changed by a file.
- The `'` before a barcode or a code keeps Excel from turning it into a number. It is removed on the way back.

## Limits

10 MB, 20,000 rows, and 1,000 changed rows in one file. Pictures and the long description of a product are changed in the panel.

To take an import back, open it under «ورود از فایل» and put the values of the column «قبل» into a fresh download.

Downloading orders and customers writes personal data to a computer of the shop. The log keeps who downloaded which list and how many rows (`cms.data.exported`); delete the file after use.
