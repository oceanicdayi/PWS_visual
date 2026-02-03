import re
import json
import os

def parse_pws_log(file_path):
    events = {}
    current_event_id = None
    current_report = None
    
    # Regex patterns
    # --EQ-- OT: 2022/01/04 07:17:30.25, ST: 2022/01/04 07:17:57.48, lon: 122.070, lat: 24.100, dep: 10.000000, mag: 4.900000, mark: 236, nth: 6, FIRST 
    eq_pattern = re.compile(r"--EQ-- OT: (.*?), ST: (.*?), lon: ([\d\.]+), lat: ([\d\.]+), dep: ([\d\.]+), mag: ([\d\.]+), mark: (\w+), nth: (\d+), (.*)")
    
    # Site:  TAP, lon: 121.564, lat: 25.040, Si: 1.948000, dist: 156.455464, pga: 0.934055 ---- s_index[0]= 0 
    site_pattern = re.compile(r"Site:\s+(\w+), lon: ([\d\.]+), lat: ([\d\.]+), Si: ([\d\.]+), dist: ([\d\.]+), pga: ([\d\.]+)")

    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            lines = f.readlines()
    except UnicodeDecodeError:
        with open(file_path, 'r', encoding='latin-1') as f: # Fallback
            lines = f.readlines()

    for line in lines:
        line = line.strip()
        
        # Check for Earthquake Header
        eq_match = eq_pattern.match(line)
        if eq_match:
            origin_time = eq_match.group(1)
            system_time = eq_match.group(2)
            lon = float(eq_match.group(3))
            lat = float(eq_match.group(4))
            dep = float(eq_match.group(5))
            mag = float(eq_match.group(6))
            mark = eq_match.group(7) # Event ID
            nth = int(eq_match.group(8))
            msg_type = eq_match.group(9).strip()
            
            current_event_id = mark
            
            if current_event_id not in events:
                events[current_event_id] = {
                    "id": current_event_id,
                    "reports": []
                }
            
            current_report = {
                "nth": nth,
                "type": msg_type,
                "origin_time": origin_time,
                "system_time": system_time,
                "epicenter": {
                    "lon": lon,
                    "lat": lat,
                    "depth": dep,
                    "mag": mag
                },
                "sites": []
            }
            events[current_event_id]["reports"].append(current_report)
            continue
            
        # Check for Site Data
        if current_report is not None:
            site_match = site_pattern.match(line)
            if site_match:
                site_code = site_match.group(1)
                site_lon = float(site_match.group(2))
                site_lat = float(site_match.group(3))
                site_si = float(site_match.group(4))
                site_dist = float(site_match.group(5))
                site_pga = float(site_match.group(6))
                
                current_report["sites"].append({
                    "code": site_code,
                    "lon": site_lon,
                    "lat": site_lat,
                    "si": site_si,
                    "dist": site_dist,
                    "pga": site_pga
                })

    return events

def main():
    log_file = r"../pws_log.txt"
    # Ensure relative path works from script location
    script_dir = os.path.dirname(os.path.abspath(__file__))
    log_path = os.path.join(script_dir, log_file)
    output_path = os.path.join(script_dir, "data.js")
    
    print(f"Reading log from: {log_path}")
    
    if not os.path.exists(log_path):
        print(f"Error: File not found at {log_path}")
        return

    events = parse_pws_log(log_path)
    print(f"Found {len(events)} events.")
    
    # Sort events by latest origin time (using the first report of each event)
    sorted_events_list = []
    for evt_id, evt_data in events.items():
        if evt_data["reports"]:
            # Use origin time of first report for sorting
            evt_data["time"] = evt_data["reports"][0]["origin_time"]
            sorted_events_list.append(evt_data)
            
    # Sort descending
    sorted_events_list.sort(key=lambda x: x["time"], reverse=True)

    # Wrap in a JS variable
    json_str = json.dumps(sorted_events_list, indent=2)
    js_content = f"const earthquakeData = {json_str};\n"
    
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(js_content)
    
    print(f"Data written to {output_path}")

if __name__ == "__main__":
    main()
