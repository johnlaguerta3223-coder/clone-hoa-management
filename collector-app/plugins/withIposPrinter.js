const fs = require("fs")
const path = require("path")
const { withDangerousMod, withMainApplication } = require("@expo/config-plugins")

const PACKAGE_DIR = path.join("com", "uhvhai", "collector", "printer")
const PACKAGE_NAME = "com.uhvhai.collector.printer"

const IPOS_PRINTER_MODULE_JAVA = `package ${PACKAGE_NAME};

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothClass;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.util.Base64;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.io.OutputStream;
import java.lang.reflect.Method;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

public class IposPrinterModule extends ReactContextBaseJavaModule {
  private static final UUID SPP_UUID =
      UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

  private static final Pattern PRINTER_NAME_PATTERN =
      Pattern.compile(
          "ipos|innerprinter|inner|printer|q5|pos|thermal|mpt|rpp|bt[-_ ]?58|bt[-_ ]?80|xp[-_ ]?58|gprinter",
          Pattern.CASE_INSENSITIVE
      );

  public IposPrinterModule(ReactApplicationContext reactContext) {
    super(reactContext);
  }

  @NonNull
  @Override
  public String getName() {
    return "IposPrinterModule";
  }

  @ReactMethod
  public void printEscPos(
      final String base64Bytes,
      final String printerType,
      final String printerTarget,
      final Promise promise
  ) {
    new Thread(() -> {
      try {
        byte[] data = Base64.decode(base64Bytes, Base64.DEFAULT);

        // 1. Direct TCP ESC/POS (port 9100) when configured as network printer
        if ("escpos_network".equalsIgnoreCase(printerType)
            && printerTarget != null
            && !printerTarget.trim().isEmpty()) {
          String target = printerTarget.trim();
          String host = target;
          int port = 9100;
          int colonIdx = target.lastIndexOf(':');
          if (colonIdx > 0 && colonIdx < target.length() - 1) {
            host = target.substring(0, colonIdx);
            try {
              port = Integer.parseInt(target.substring(colonIdx + 1));
            } catch (NumberFormatException ignored) {
              port = 9100;
            }
          }
          try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), 3000);
            OutputStream out = socket.getOutputStream();
            out.write(data);
            out.flush();
            Thread.sleep(200);
          }
          WritableMap res = Arguments.createMap();
          res.putBoolean("success", true);
          res.putString("method", "Network ESC/POS");
          res.putString("printerName", host + ":" + port);
          promise.resolve(res);
          return;
        }

        // 2. Direct Bluetooth Classic SPP (Q5PRO built-in InnerPrinter / IposPrinter or paired 58mm/80mm)
        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        if (adapter == null || !adapter.isEnabled()) {
          WritableMap res = Arguments.createMap();
          res.putBoolean("success", false);
          res.putString("error", "Bluetooth is disabled or unavailable.");
          promise.resolve(res);
          return;
        }

        Set<BluetoothDevice> bonded = adapter.getBondedDevices();
        if (bonded == null || bonded.isEmpty()) {
          WritableMap res = Arguments.createMap();
          res.putBoolean("success", false);
          res.putString("error", "No paired Bluetooth printer found.");
          promise.resolve(res);
          return;
        }

        BluetoothDevice targetDevice = selectPrinterDevice(bonded, printerTarget);
        if (targetDevice == null) {
          WritableMap res = Arguments.createMap();
          res.putBoolean("success", false);
          res.putString("error", "No matching thermal printer paired.");
          promise.resolve(res);
          return;
        }

        adapter.cancelDiscovery();
        BluetoothSocket socket = null;
        try {
          try {
            socket = targetDevice.createRfcommSocketToServiceRecord(SPP_UUID);
            socket.connect();
          } catch (Exception primaryError) {
            if (socket != null) {
              try { socket.close(); } catch (Exception ignored) {}
            }
            // Fallback RFCOMM channel 1 for older Android 6 POS handhelds
            Method m = targetDevice.getClass().getMethod("createRfcommSocket", int.class);
            socket = (BluetoothSocket) m.invoke(targetDevice, 1);
            socket.connect();
          }

          OutputStream out = socket.getOutputStream();
          int chunkSize = 256;
          for (int i = 0; i < data.length; i += chunkSize) {
            int len = Math.min(chunkSize, data.length - i);
            out.write(data, i, len);
            out.flush();
            Thread.sleep(15);
          }
          Thread.sleep(300);

          String deviceName = targetDevice.getName();
          if (deviceName == null || deviceName.trim().isEmpty()) {
            deviceName = "IposPrinter";
          }

          WritableMap res = Arguments.createMap();
          res.putBoolean("success", true);
          res.putString("method", "Bluetooth Direct");
          res.putString("printerName", deviceName);
          promise.resolve(res);
        } finally {
          if (socket != null) {
            try { socket.close(); } catch (Exception ignored) {}
          }
        }
      } catch (Exception e) {
        WritableMap res = Arguments.createMap();
        res.putBoolean("success", false);
        res.putString("error", e.getMessage() != null ? e.getMessage() : "Direct print failed.");
        promise.resolve(res);
      }
    }).start();
  }

  private BluetoothDevice selectPrinterDevice(
      Set<BluetoothDevice> bonded,
      String preferredTarget
  ) {
    String targetLower =
        preferredTarget != null ? preferredTarget.trim().toLowerCase(Locale.US) : "";

    // Exact match against configured printer_target (name or MAC address)
    if (!targetLower.isEmpty()) {
      for (BluetoothDevice d : bonded) {
        String name = d.getName() != null ? d.getName().toLowerCase(Locale.US) : "";
        String addr = d.getAddress() != null ? d.getAddress().toLowerCase(Locale.US) : "";
        if (name.contains(targetLower) || addr.equals(targetLower)) {
          return d;
        }
      }
    }

    // Match common POS/thermal printer names (IposPrinter, InnerPrinter, Q5, POS-58, etc.)
    for (BluetoothDevice d : bonded) {
      String name = d.getName();
      if (name != null && PRINTER_NAME_PATTERN.matcher(name).find()) {
        return d;
      }
    }

    // Match Bluetooth Imaging/Printer device class (0x0600)
    for (BluetoothDevice d : bonded) {
      BluetoothClass btClass = d.getBluetoothClass();
      if (btClass != null
          && btClass.getMajorDeviceClass() == BluetoothClass.Device.Major.IMAGING) {
        return d;
      }
    }

    return null;
  }
}
`

const IPOS_PRINTER_PACKAGE_JAVA = `package ${PACKAGE_NAME};

import androidx.annotation.NonNull;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class IposPrinterPackage implements ReactPackage {
  @NonNull
  @Override
  public List<NativeModule> createNativeModules(@NonNull ReactApplicationContext reactContext) {
    List<NativeModule> modules = new ArrayList<>();
    modules.add(new IposPrinterModule(reactContext));
    return modules;
  }

  @NonNull
  @Override
  public List<ViewManager> createViewManagers(@NonNull ReactApplicationContext reactContext) {
    return Collections.emptyList();
  }
}
`

function withIposPrinter(config) {
  config = withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const targetDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "java",
        PACKAGE_DIR
      )
      fs.mkdirSync(targetDir, { recursive: true })
      fs.writeFileSync(
        path.join(targetDir, "IposPrinterModule.java"),
        IPOS_PRINTER_MODULE_JAVA,
        "utf8"
      )
      fs.writeFileSync(
        path.join(targetDir, "IposPrinterPackage.java"),
        IPOS_PRINTER_PACKAGE_JAVA,
        "utf8"
      )
      return modConfig
    },
  ])

  config = withMainApplication(config, (modConfig) => {
    let contents = modConfig.modResults.contents
    const importLine = `import ${PACKAGE_NAME}.IposPrinterPackage`

    if (!contents.includes("IposPrinterPackage")) {
      if (modConfig.modResults.language === "kt") {
        contents = contents.replace(
          /package\s+[\w.]+/,
          (match) => `${match}\n${importLine}`
        )
        contents = contents.replace(
          /PackageList\(this\)\.packages\.apply\s*\{/,
          (match) => `${match}\n              add(IposPrinterPackage())`
        )
      } else {
        contents = contents.replace(
          /package\s+[\w.]+;/,
          (match) => `${match}\n${importLine};`
        )
        contents = contents.replace(
          /return packages;/,
          `packages.add(new IposPrinterPackage());\n      return packages;`
        )
      }
    }

    modConfig.modResults.contents = contents
    return modConfig
  })

  return config
}

module.exports = withIposPrinter
