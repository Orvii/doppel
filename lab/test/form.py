"""Isolated test window for the Linux AT-SPI driver."""
import gi
gi.require_version("Gtk", "4.0")
from gi.repository import GLib, Gtk

window = Gtk.Window(title="Doppel test")
box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
entry = Gtk.Entry()
entry.update_property([Gtk.AccessibleProperty.LABEL], ["Name"])
box.append(entry)
choices = Gtk.ListBox()
for name in ("Blue", "Green"):
    choices.append(Gtk.Label(label=name))
box.append(choices)
button = Gtk.Button(label="Save")
status = Gtk.Label(label="Ready")
box.append(button)
box.append(status)

def save(_):
    row = choices.get_selected_row()
    choice = row.get_child().get_label() if row else "none"
    status.set_text(f"Saved {entry.get_text()} {choice}")

button.connect("clicked", save)
def reset(_):
    entry.set_text("")
    choices.unselect_all()
    status.set_text("Ready")

clear = Gtk.Button(label="Reset")
clear.connect("clicked", reset)
box.append(clear)
window.set_child(box)
window.present()
GLib.MainLoop().run()
