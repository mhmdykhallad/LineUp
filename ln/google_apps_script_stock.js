/*
 * LineUp Store — Google Apps Script
 *
 * Sheet tabs: "Inventory" and "Orders"
 * Inventory header: Product | XS | S | M | L | XL | XXL | XXXL
 * Orders header: Order ID | Date | First Name | Last Name | Email | Phone | Address | City | Items | Subtotal | Delivery | Service Fee | Total
 *
 * Deploy as Web App (execute as me, access anyone)
 */

function doPost(e) {
    try {
        var data = JSON.parse(e.postData.contents);
        var ss = SpreadsheetApp.getActiveSpreadsheet();

        // log + reduce stock
        logOrder(ss, data);
        reduceInventory(ss, data.items);

        return ContentService
            .createTextOutput(JSON.stringify({ status: 'success' }))
            .setMimeType(ContentService.MimeType.JSON);

    } catch (error) {
        Logger.log('Error in doPost: ' + error.toString());
        return ContentService
            .createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
            .setMimeType(ContentService.MimeType.JSON);
    }
}

// log order to Orders sheet
function logOrder(ss, data) {
    var ordersSheet = ss.getSheetByName('Orders');
    if (!ordersSheet) {
        Logger.log('Orders sheet not found!');
        return;
    }

    var customer = data.customer || {};
    var summary = data.orderSummary || {};

    // Build items string: "2x Real Madrid Home (L), 1x Liverpool Home (M)"
    var itemsText = '';
    if (data.items && data.items.length > 0) {
        itemsText = data.items.map(function (item) {
            return item.quantity + 'x ' + item.name;
        }).join(', ');
    }

    // auto increment order id
    var lastRow = ordersSheet.getLastRow();
    var orderId = 1;
    if (lastRow > 1) {
        var lastId = ordersSheet.getRange(lastRow, 1).getValue();
        orderId = (parseInt(lastId) || 0) + 1;
    }

    ordersSheet.appendRow([
        orderId,                             // Order ID
        new Date(),                          // Date
        customer.firstName || '',            // First Name
        customer.lastName || '',             // Last Name
        customer.email || '',                // Email
        customer.phone || '',                // Phone
        customer.address || '',              // Address
        customer.city || '',                 // City
        itemsText,                           // Items
        summary.subtotal || '0.00',          // Subtotal
        summary.delivery || '0.00',          // Delivery
        summary.serviceFee || '0.00',        // Service Fee
        summary.total || '0.00'
    ]);
}

// reduce stock based on order
function reduceInventory(ss, items) {
    var inventorySheet = ss.getSheetByName('Inventory');
    if (!inventorySheet) {
        Logger.log('Inventory sheet not found!');
        return;
    }

    var dataRange = inventorySheet.getDataRange();
    var values = dataRange.getValues();

    var headers = values[0];

    var sizeColMap = {};
    for (var c = 1; c < headers.length; c++) {
        sizeColMap[headers[c].toString().toUpperCase().trim()] = c;
    }

    var productRowMap = {};
    for (var r = 1; r < values.length; r++) {
        productRowMap[values[r][0].toString().toLowerCase().trim()] = r;
    }

    if (!items || items.length === 0) return;

    items.forEach(function (item) {
        // parse "Liverpool Home (M)" -> product + size
        var match = item.name.match(/^(.+?)\s*\((\w+)\)$/);
        if (!match) {
            Logger.log('Could not parse item name: ' + item.name);
            return;
        }

        var productName = match[1].trim().toLowerCase();
        var size = match[2].trim().toUpperCase();
        var qty = parseInt(item.quantity) || 1;

        var rowIndex = productRowMap[productName];
        if (rowIndex === undefined) {
            Logger.log('Product not found in inventory: ' + productName);
            return;
        }

        var colIndex = sizeColMap[size];
        if (colIndex === undefined) {
            Logger.log('Size column not found: ' + size);
            return;
        }

        // reduce (min 0)
        var currentStock = parseInt(values[rowIndex][colIndex]) || 0;
        var newStock = Math.max(0, currentStock - qty);

        // Update the cell (row & col are 1-indexed in Sheets API)
        inventorySheet.getRange(rowIndex + 1, colIndex + 1).setValue(newStock);

        Logger.log('Updated: ' + match[1].trim() + ' ' + size + ': ' + currentStock + ' → ' + newStock);
    });
}

// GET: return stock as JSON, optionally add new product
function doGet(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Inventory');
  var data = sheet.getDataRange().getValues();
  
  // Check if a new product needs to be added
  var action = e && e.parameter && e.parameter.action;
  if (action === 'addProduct') {
    var newProduct = e.parameter.product;
    if (newProduct) {
      // Check if product already exists
      var exists = false;
      for (var i = 1; i < data.length; i++) {
        if (data[i][0] === newProduct) {
          exists = true;
          break;
        }
      }
      if (!exists) {
        // add with 0 stock
        sheet.appendRow([newProduct, 0, 0, 0, 0, 0, 0, 0]);
      }
    }
    // Refresh data after adding
    data = sheet.getDataRange().getValues();
  }
  
  var inventory = {};
  var headers = data[0];
  
  for (var i = 1; i < data.length; i++) {
    var product = data[i][0];
    if (!product) continue;
    var sizes = {};
    for (var j = 1; j < headers.length; j++) {
      sizes[headers[j]] = parseInt(data[i][j]) || 0;
    }
    inventory[product] = sizes;
  }
  
  return ContentService.createTextOutput(JSON.stringify(inventory))
    .setMimeType(ContentService.MimeType.JSON);
}
