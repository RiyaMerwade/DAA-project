#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <queue>
#include <unordered_map>

using namespace std;

vector<string> split(string input, char delimiter) {
    vector<string> result;
    stringstream ss(input);
    string item;

    while (getline(ss, item, delimiter)) {
        if (!item.empty()) {
            result.push_back(item);
        }
    }

    return result;
}

// 1. MERGE SORT - Sort inventory by expiry date
void merge(vector<string>& arr, int left, int mid, int right) {
    vector<string> temp;
    int i = left, j = mid + 1;

    while (i <= mid && j <= right) {
        if (arr[i] <= arr[j])
            temp.push_back(arr[i++]);
        else
            temp.push_back(arr[j++]);
    }

    while (i <= mid) temp.push_back(arr[i++]);
    while (j <= right) temp.push_back(arr[j++]);

    for (int k = 0; k < (int)temp.size(); k++)
        arr[left + k] = temp[k];
}

void mergeSort(vector<string>& arr, int left, int right) {
    if (left >= right) return;

    int mid = left + (right - left) / 2;

    mergeSort(arr, left, mid);
    mergeSort(arr, mid + 1, right);
    merge(arr, left, mid, right);
}

// 2. HASHING - Find donors using blood group as key
void hashSearch(vector<string> donors, string target) {
    unordered_map<string, vector<int>> donorHashTable;

    for (int i = 0; i < (int)donors.size(); i++) {
        donorHashTable[donors[i]].push_back(i + 1);
    }

    cout << "Hash Table created successfully.\n";
    cout << "Searching for blood group: " << target << "\n";

    auto it = donorHashTable.find(target);

    if (it != donorHashTable.end()) {
        cout << "Matching donor positions: ";

        for (int position : it->second) {
            cout << position << " ";
        }

        cout << "\nTotal matching donors: "
             << it->second.size() << "\n";
    } else {
        cout << "No matching donors found.\n";
    }
}

// 3. MAX HEAP - Prioritize emergency requests
struct Request {
    int id;
    int urgency;
};

struct CompareRequest {
    bool operator()(const Request& a, const Request& b) {
        if (a.urgency == b.urgency)
            return a.id > b.id;

        return a.urgency < b.urgency;
    }
};

void prioritizeRequests(vector<string> requests) {
    priority_queue<Request, vector<Request>, CompareRequest> pq;

    for (string item : requests) {
        size_t pos = item.find(':');

        if (pos == string::npos) continue;

        try {
            int id = stoi(item.substr(0, pos));
            int urgency = stoi(item.substr(pos + 1));

            if (urgency < 1 || urgency > 5) continue;

            pq.push({id, urgency});
        } catch (...) {
            continue;
        }
    }

    cout << "Emergency processing order:\n";

    while (!pq.empty()) {
        Request current = pq.top();
        pq.pop();

        cout << "Request ID: " << current.id
             << " | Urgency: " << current.urgency << "\n";
    }
}

// 4. BFS - Explore connected blood banks
void bfs(int vertices, string edges, int start) {
    if (vertices <= 0 || start < 0 || start >= vertices) {
        cout << "Invalid graph input\n";
        return;
    }

    vector<vector<int>> graph(vertices);
    vector<bool> visited(vertices, false);

    vector<string> edgeList = split(edges, ',');

    for (string edge : edgeList) {
        size_t pos = edge.find('-');

        if (pos == string::npos) continue;

        try {
            int u = stoi(edge.substr(0, pos));
            int v = stoi(edge.substr(pos + 1));

            if (u < 0 || v < 0 || u >= vertices || v >= vertices)
                continue;

            graph[u].push_back(v);
            graph[v].push_back(u);
        } catch (...) {
            continue;
        }
    }

    queue<int> q;
    visited[start] = true;
    q.push(start);

    cout << "BFS reachable blood bank order: ";

    while (!q.empty()) {
        int current = q.front();
        q.pop();

        cout << current << " ";

        for (int neighbour : graph[current]) {
            if (!visited[neighbour]) {
                visited[neighbour] = true;
                q.push(neighbour);
            }
        }
    }

    cout << "\n";
}

int main(int argc, char* argv[]) {
    if (argc < 2) {
        cout << "Usage: smart_blood_bank <algorithm> <arguments>\n";
        return 1;
    }

    string algorithm = argv[1];

    if (algorithm == "sort") {
        if (argc < 3) return 1;

        vector<string> dates = split(argv[2], ',');

        mergeSort(dates, 0, (int)dates.size() - 1);

        cout << "Inventory sorted by earliest expiry:\n";

        for (string date : dates)
            cout << date << "\n";
    }
    else if (algorithm == "hash") {
        if (argc < 4) return 1;

        hashSearch(split(argv[3], ','), argv[2]);
    }
    else if (algorithm == "priority") {
        if (argc < 3) return 1;

        prioritizeRequests(split(argv[2], ','));
    }
    else if (algorithm == "bfs") {
        if (argc < 5) return 1;

        try {
            bfs(stoi(argv[2]), argv[3], stoi(argv[4]));
        } catch (...) {
            cout << "Invalid BFS arguments\n";
            return 1;
        }
    }
    else {
        cout << "Unknown algorithm\n";
        return 1;
    }

    return 0;
}
