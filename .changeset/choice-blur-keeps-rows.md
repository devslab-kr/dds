---
"@devslab/dds-solid": patch
"@devslab/dds-react": patch
---

Combobox and TimePicker keep the rows of an open list when focus leaves the text box, until the list closes. Restoring the label used to unfilter the list while it was still open, so it grew under the pointer: a press on a button below the field ended on an option, the button's click never fired, and inside a dialog the list stayed open over the dialog's buttons.
